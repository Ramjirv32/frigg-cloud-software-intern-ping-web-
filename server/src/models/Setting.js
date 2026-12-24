const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    maxMonitorsPerUser: { type: Number, default: 25, min: 1, max: 500 },
    minIntervalMinutes: { type: Number, default: 1, enum: [1, 5, 15, 30, 60] },
    registrationEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

settingSchema.statics.getGlobal = async function getGlobal() {
  let doc = await this.findOne({ key: 'global' });
  if (!doc) {
    doc = await this.create({ key: 'global' });
  }
  return doc;
};

module.exports = mongoose.model('Setting', settingSchema);
