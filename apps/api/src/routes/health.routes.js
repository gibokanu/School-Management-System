import { Router } from 'express';

import { env } from '../config/env.js';
import { isMongoReady } from '../db/mongoose.js';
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

healthRouter.get('/readiness', (_req, res) => {
  const mongoReady = isMongoReady();
  const statusCode = mongoReady ? 200 : 503;
  res.status(statusCode).json(
    successResponse({
      status: mongoReady ? 'ready' : 'not_ready',
      version: env.RELEASE_VERSION,
      checks: {
        api: true,
        mongo: mongoReady,
      },
    }),
  );
});
