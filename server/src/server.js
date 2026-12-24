const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');
const logger = require('./utils/logger');

async function start() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      logger.info(`PingBoard API listening on port ${env.port}`, { env: env.nodeEnv });
    });
  } catch (err) {
    logger.error('Failed to start server', { message: err.message });
    process.exit(1);
  }
}

start();
