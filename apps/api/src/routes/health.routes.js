import { Router } from 'express';

import { env } from '../config/env.js';
import { isDatabaseReady } from '../db/prisma.js';
import { successResponse } from '../utils/responses.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.json(
    successResponse({
      status: 'ok',
      version: env.RELEASE_VERSION,
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    }),
  );
});

healthRouter.get('/readiness', async (_req, res) => {
  const databaseReady = await isDatabaseReady();
  const statusCode = databaseReady ? 200 : 503;
  res.status(statusCode).json(
    successResponse({
      status: databaseReady ? 'ready' : 'not_ready',
      version: env.RELEASE_VERSION,
      checks: {
        api: true,
        database: databaseReady,
      },
    }),
  );
});
