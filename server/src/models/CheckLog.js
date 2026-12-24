const mongoose = require('mongoose');

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

const checkLogSchema = new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['up', 'down', 'error'], required: true },
  statusCode: { type: Number, default: null },
  latencyMs: { type: Number, default: null },
  error: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

checkLogSchema.index({ monitor: 1, createdAt: -1 });
checkLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: THIRTY_DAYS_SECONDS });

module.exports = mongoose.model('CheckLog', checkLogSchema);
