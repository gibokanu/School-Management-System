import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './db/prisma.js';
import { logger } from './utils/logger.js';

const app = createApp();

function startupDiagnostics() {
  return {
    environment: env.NODE_ENV,
    releaseVersion: env.RELEASE_VERSION,
    port: env.PORT,
    clientUrl: env.CLIENT_URL,
    cookieSecure: env.COOKIE_SECURE,
    cookieSameSite: env.COOKIE_SAME_SITE,
    defaultCurrency: env.DEFAULT_CURRENCY,
    backupDir: env.BACKUP_DIR,
    nodeVersion: process.version,
  };
}

async function start() {
  logger.info('startup_diagnostics', startupDiagnostics());
  await connectDatabase();

  const server = app.listen(env.PORT, () => {
    logger.info('api_started', startupDiagnostics());
  });

  const shutdown = async (signal) => {
    logger.info('shutdown_started', { signal });
    server.close(async () => {
      await disconnectDatabase();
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
