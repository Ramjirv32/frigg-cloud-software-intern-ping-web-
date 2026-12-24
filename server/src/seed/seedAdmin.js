const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Setting = require('../models/Setting');
const logger = require('../utils/logger');

async function seedAdmin() {
  await connectDB();

  await Setting.getGlobal();

  const email = env.adminEmail.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    logger.info('Admin user already exists, skipping creation', { email });
  } else {
    const passwordHash = await bcrypt.hash(env.adminPassword, 12);
    await User.create({
      name: env.adminName,
      email,
      passwordHash,
      role: 'admin',
      timezone: 'UTC',
    });
    logger.info('Admin user created', { email });
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  logger.error('Admin seed failed', { message: err.message });
  process.exit(1);
});
