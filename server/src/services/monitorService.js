const mongoose = require('mongoose');
const Monitor = require('../models/Monitor');
const CheckLog = require('../models/CheckLog');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const { encrypt, decrypt } = require('../utils/encryption');
const { assertUrlAllowedForFetch } = require('../utils/ssrf');

const SORTS = {
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  updatedAt: { updatedAt: 1 },
  '-updatedAt': { updatedAt: -1 },
  name: { name: 1 },
  '-name': { name: -1 },
  nextRunAt: { nextRunAt: 1 },
  '-nextRunAt': { nextRunAt: -1 },
  intervalMinutes: { intervalMinutes: 1 },
  '-intervalMinutes': { intervalMinutes: -1 },
};

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function notFoundError() {
  return new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
}

// Encrypted blobs never leave via toSafeJSON; the decrypted headers/body
// are attached explicitly here, only on owner-scoped reads/writes.
function withDecrypted(doc) {
  let headers = {};
  if (doc.headersEncrypted) {
    headers = JSON.parse(decrypt(doc.headersEncrypted));
  }
  const body = doc.bodyEncrypted ? decrypt(doc.bodyEncrypted) : '';
  return { ...doc.toSafeJSON(), headers, body };
}

function encryptHeaders(headers) {
  if (!headers || Object.keys(headers).length === 0) return null;
  return encrypt(JSON.stringify(headers));
}

async function findOwnedMonitor(ownerId, id) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw notFoundError();
  const monitor = await Monitor.findOne({ _id: id, owner: ownerId });
  if (!monitor) throw notFoundError();
  return monitor;
}

async function create(ownerId, data) {
  await assertUrlAllowedForFetch(data.url);
  const monitor = new Monitor({
    owner: ownerId,
    name: data.name,
    url: data.url,
    method: data.method,
    headersEncrypted: encryptHeaders(data.headers),
    bodyEncrypted: data.body ? encrypt(data.body) : null,
    intervalMinutes: data.intervalMinutes,
    timeoutSeconds: data.timeoutSeconds,
    expectedStatusCodes: data.expectedStatusCodes,
    keyword: data.keyword,
    keywordMustExist: data.keywordMustExist,
    tags: data.tags,
    isPaused: data.isPaused,
    nextRunAt: new Date(),
  });
  await monitor.save();
  return withDecrypted(monitor);
}

async function list(ownerId, { page, limit, search, tag, isPaused, status, sort }) {
  const filter = { owner: ownerId };
  if (search) {
    const regex = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ name: regex }, { url: regex }];
  }
  if (tag) filter.tags = tag;
  if (isPaused !== undefined) filter.isPaused = isPaused;
  if (status) filter.lastStatus = status;

  const total = await Monitor.countDocuments(filter);
  const docs = await Monitor.find(filter)
    .sort(SORTS[sort] || SORTS['-createdAt'])
    .skip((page - 1) * limit)
    .limit(limit);

  return {
    items: docs.map(withDecrypted),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function getById(ownerId, id) {
  const monitor = await findOwnedMonitor(ownerId, id);
  return withDecrypted(monitor);
}

async function update(ownerId, id, data) {
  const monitor = await findOwnedMonitor(ownerId, id);

  if (data.url !== undefined && data.url !== monitor.url) {
    await assertUrlAllowedForFetch(data.url);
  }

  const fields = [
    'name',
    'url',
    'method',
    'intervalMinutes',
    'timeoutSeconds',
    'expectedStatusCodes',
    'keyword',
    'keywordMustExist',
    'tags',
    'isPaused',
  ];
  for (const field of fields) {
    if (data[field] !== undefined) monitor[field] = data[field];
  }
  if (data.headers !== undefined) {
    monitor.headersEncrypted = encryptHeaders(data.headers);
  }
  if (data.body !== undefined) {
    monitor.bodyEncrypted = data.body ? encrypt(data.body) : null;
  }

  await monitor.save();
  return withDecrypted(monitor);
}

async function remove(ownerId, id) {
  const monitor = await findOwnedMonitor(ownerId, id);
  const monitorId = monitor._id;
  await CheckLog.deleteMany({ monitor: monitorId, owner: ownerId });
  await Incident.deleteMany({ monitor: monitorId, owner: ownerId });
  await monitor.deleteOne();
  return { id: monitorId.toString() };
}

async function clone(ownerId, id) {
  const source = await findOwnedMonitor(ownerId, id);
  const copy = new Monitor({
    owner: ownerId,
    name: `${source.name} (copy)`,
    url: source.url,
    method: source.method,
    headersEncrypted: source.headersEncrypted,
    bodyEncrypted: source.bodyEncrypted,
    intervalMinutes: source.intervalMinutes,
    timeoutSeconds: source.timeoutSeconds,
    expectedStatusCodes: [...source.expectedStatusCodes],
    keyword: source.keyword,
    keywordMustExist: source.keywordMustExist,
    tags: [...source.tags],
    isPaused: source.isPaused,
    lastCheckedAt: null,
    lastStatus: 'unknown',
    lastStatusCode: null,
    lastLatencyMs: null,
    consecutiveFailures: 0,
    nextRunAt: new Date(),
  });
  await copy.save();
  return withDecrypted(copy);
}

async function bulkSetPaused(ownerId, ids, isPaused) {
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.some((id) => !mongoose.Types.ObjectId.isValid(id))
  ) {
    throw new AppError(400, 'INVALID_IDS', 'ids must be a non-empty array of valid ids');
  }
  const result = await Monitor.updateMany(
    { _id: { $in: ids }, owner: ownerId },
    { $set: { isPaused } }
  );
  return { matched: result.matchedCount, modified: result.modifiedCount };
}

module.exports = {
  create,
  list,
  getById,
  update,
  remove,
  clone,
  bulkSetPaused,
};
