require('dotenv').config();

const required = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

if (process.env.NODE_ENV !== 'test') {
  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'test-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'test-refresh-secret',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  encryptionKey: process.env.ENCRYPTION_KEY || '',
  adminName: process.env.ADMIN_NAME || 'PingBoard Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@pingboard.local',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
};
