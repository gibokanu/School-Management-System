import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';

import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { requestId } from './middleware/request-id.js';
import { requestLogger } from './middleware/request-logger.js';
import { authRouter } from './routes/auth.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { usersRouter } from './routes/users.routes.js';
import { academicRouter } from './modules/academics/routes/academic.routes.js';
import { attendanceRouter } from './modules/attendance/routes/attendance.routes.js';
import { assessmentRouter } from './modules/assessments/routes/assessment.routes.js';
import { financeRouter } from './modules/fees/routes/finance.routes.js';
import { peopleRouter } from './modules/people/routes/people.routes.js';
import { platformRouter } from './modules/platform/routes/platform.routes.js';
import { resultRouter } from './modules/reports/routes/result.routes.js';
import { schoolRouter } from './modules/setup/routes/school.routes.js';

export function createApp() {
  const app = express();

  app.use(requestId);
  app.use(requestLogger);
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(cookieParser());
  app.use(express.json());
  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use('/api/v1', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/school', schoolRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1', academicRouter);
  app.use('/api/v1', peopleRouter);
  app.use('/api/v1', attendanceRouter);
  app.use('/api/v1', assessmentRouter);
  app.use('/api/v1', financeRouter);
  app.use('/api/v1', resultRouter);
  app.use('/api/v1', platformRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
