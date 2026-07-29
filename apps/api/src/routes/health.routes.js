import { Router } from 'express';

import { isMongoReady } from '../db/mongoose.js';
import { successResponse } from '../utils/responses.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.json(successResponse({ status: 'ok' }));
});

healthRouter.get('/readiness', (_req, res) => {
  res.json(
    successResponse({
      status: 'ready',
      checks: {
        api: true,
        mongo: isMongoReady(),
      },
    }),
  );
});
