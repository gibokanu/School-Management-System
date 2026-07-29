import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectMongo, disconnectMongo } from './db/mongoose.js';
import { logger } from './utils/logger.js';

const app = createApp();

async function start() {
  await connectMongo();

  const server = app.listen(env.PORT, () => {
    logger.info('api_started', { port: env.PORT, environment: env.NODE_ENV });
  });

  const shutdown = async (signal) => {
    logger.info('shutdown_started', { signal });
    server.close(async () => {
      await disconnectMongo();
      logger.info('shutdown_complete');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((error) => {
  logger.error('api_start_failed', { message: error.message });
  process.exit(1);
});
