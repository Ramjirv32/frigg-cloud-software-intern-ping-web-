const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    url: { type: String, required: true, trim: true },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'],
      default: 'GET',
    },
    headersEncrypted: { type: String, default: null },
    bodyEncrypted: { type: String, default: null },
    intervalMinutes: { type: Number, enum: [1, 5, 15, 30, 60], required: true },
    timeoutSeconds: { type: Number, default: 10, min: 1, max: 60 },
    expectedStatusCodes: {
      type: [Number],
      default: [200],
      validate: {
        validator: (codes) => codes.every((c) => Number.isInteger(c) && c >= 100 && c <= 599),
        message: 'Each expected status code must be between 100 and 599',
      },
    },
    keyword: { type: String, default: '', trim: true, maxlength: 500 },
    keywordMustExist: { type: Boolean, default: true },
    tags: { type: [{ type: String, trim: true, maxlength: 50 }], default: [] },
    isPaused: { type: Boolean, default: false },
    lastCheckedAt: { type: Date, default: null },
    lastStatus: { type: String, enum: ['unknown', 'up', 'down'], default: 'unknown' },
    lastStatusCode: { type: Number, default: null },
    lastLatencyMs: { type: Number, default: null },
    consecutiveFailures: { type: Number, default: 0, min: 0 },
    nextRunAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

monitorSchema.index({ owner: 1, nextRunAt: 1 });
monitorSchema.index({ owner: 1, isPaused: 1 });

monitorSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    owner: this.owner.toString(),
    name: this.name,
    url: this.url,
    method: this.method,
    intervalMinutes: this.intervalMinutes,
    timeoutSeconds: this.timeoutSeconds,
    expectedStatusCodes: this.expectedStatusCodes,
    keyword: this.keyword,
    keywordMustExist: this.keywordMustExist,
    tags: this.tags,
    isPaused: this.isPaused,
    lastCheckedAt: this.lastCheckedAt,
    lastStatus: this.lastStatus,
    lastStatusCode: this.lastStatusCode,
    lastLatencyMs: this.lastLatencyMs,
    consecutiveFailures: this.consecutiveFailures,
    nextRunAt: this.nextRunAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Monitor', monitorSchema);
