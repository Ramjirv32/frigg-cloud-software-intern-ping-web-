const dns = require('dns');
const net = require('net');
const AppError = require('./AppError');

function isPrivateIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 0) return true; // 0.0.0.0/8 unspecified
  return false;
}

// Expand an IPv6 address into 8 numeric groups, or null if unparseable.
function expandIpv6(ip) {
  let addr = ip.toLowerCase().split('%')[0]; // strip zone id if present
  // Embedded dotted IPv4 tail, e.g. ::ffff:127.0.0.1
  const lastColon = addr.lastIndexOf(':');
  const tail = lastColon >= 0 ? addr.slice(lastColon + 1) : '';
  if (tail.includes('.')) {
    if (!net.isIP(tail) || net.isIP(tail) !== 4) return null;
    const [p, q, r, s] = tail.split('.').map(Number);
    const hi = ((p << 8) | q).toString(16);
    const lo = ((r << 8) | s).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
  }
  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const tailGroups = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
  let groups;
  if (halves.length === 2) {
    const missing = 8 - (head.length + tailGroups.length);
    if (missing < 0) return null;
    groups = [...head, ...Array(missing).fill('0'), ...tailGroups];
  } else {
    groups = head;
  }
  if (groups.length !== 8) return null;
  return groups.map((g) => parseInt(g, 16));
}

function isPrivateIpv6(ip) {
  const groups = expandIpv6(ip);
  if (!groups) return false;
  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;
  const allZero = groups.every((g) => g === 0);
  if (allZero) return true; // :: unspecified
  if (groups.slice(0, 7).every((g) => g === 0) && g7 === 1) return true; // ::1 loopback
  if ((g0 & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((g0 & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  // IPv4-mapped ::ffff:a.b.c.d — re-check the embedded IPv4 address
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    const ipv4 = `${g6 >> 8}.${g6 & 0xff}.${g7 >> 8}.${g7 & 0xff}`;
    return isPrivateIpv4(ipv4);
  }
  // IPv4-compatible ::a.b.c.d and NAT64 well-known prefix 64:ff9b::/96
  // embed an IPv4 in the last 32 bits — re-check it the same way.
  const ipv4Compatible = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0;
  const nat64 =
    g0 === 0x0064 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0;
  if (ipv4Compatible || nat64) {
    const ipv4 = `${g6 >> 8}.${g6 & 0xff}.${g7 >> 8}.${g7 & 0xff}`;
    return isPrivateIpv4(ipv4);
  }
  return false;
}

function isPrivateIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) return isPrivateIpv6(ip);
  return false;
}

function blocked(message) {
  return new AppError(400, 'URL_NOT_ALLOWED', message);
}

async function assertUrlAllowedForFetch(urlString) {
  let parsedUrl;
  try {
    parsedUrl = new URL(urlString);
  } catch {
    throw new AppError(400, 'INVALID_URL', 'URL is not a valid URL');
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw blocked('Only http:// and https:// URLs are allowed');
  }
  if (parsedUrl.username || parsedUrl.password) {
    throw blocked('URLs with embedded credentials are not allowed');
  }

  let hostname = parsedUrl.hostname.toLowerCase();
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    hostname = hostname.slice(1, -1); // Node keeps brackets on IPv6 hostnames
  }
  hostname = hostname.replace(/\.$/, '');
  if (hostname === 'localhost' || hostname.endsWith('.local')) {
    throw blocked('Localhost and .local hostnames are not allowed');
  }

  // IP literals are checked directly, without DNS.
  const literalVersion = net.isIP(hostname);
  if (literalVersion) {
    if (isPrivateIp(hostname)) {
      throw blocked('URL resolves to a private or non-public IP address');
    }
    return { url: parsedUrl, addresses: [{ address: hostname, family: literalVersion }] };
  }

  let addresses;
  try {
    addresses = await dns.promises.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new AppError(400, 'DNS_LOOKUP_FAILED', 'Hostname could not be resolved');
  }
  if (!addresses || addresses.length === 0) {
    throw new AppError(400, 'DNS_LOOKUP_FAILED', 'Hostname could not be resolved');
  }
  if (addresses.some((entry) => isPrivateIp(entry.address))) {
    throw blocked('URL resolves to a private or non-public IP address');
  }

  return { url: parsedUrl, addresses };
}

module.exports = { assertUrlAllowedForFetch, isPrivateIp };
