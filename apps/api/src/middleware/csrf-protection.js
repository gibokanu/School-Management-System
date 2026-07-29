import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

export function requireTrustedOrigin(req, _res, next) {
  if (env.NODE_ENV === 'test') return next();
  const origin = req.get('origin');
  if (!origin || origin !== env.CLIENT_URL) {
    return next(new AppError('CSRF_CHECK_FAILED', 'Request origin is not trusted.', 403));
  }
  return next();
}
