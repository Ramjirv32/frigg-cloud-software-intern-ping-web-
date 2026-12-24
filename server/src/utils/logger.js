const SENSITIVE_KEYS = [
  'password',
  'currentPassword',
  'newPassword',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'cookie',
  'secret',
  'webhookUrl',
  'headers',
  'body',
];

function maskSecrets(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(maskSecrets);

  const sanitized = {};
  for (const [k, v] of Object.entries(value)) {
    const isSensitive = SENSITIVE_KEYS.some((s) =>
      k.toLowerCase().includes(s.toLowerCase())
    );
    sanitized[k] = isSensitive ? '[REDACTED]' : maskSecrets(v);
  }
  return sanitized;
}

function log(level, message, meta) {
  if (process.env.NODE_ENV === 'test' && level !== 'error') return;
  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta: maskSecrets(meta) } : {}),
  };
  console[level === 'error' ? 'error' : 'log'](JSON.stringify(entry));
}

module.exports = {
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
  maskSecrets,
};
