import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from '../utils/app-error.js';

export function authenticate(req, _res, next) {
  const header = req.get('authorization');

  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('AUTHENTICATION_REQUIRED', 'Authentication token is required.', 401));
  }

  try {
    req.user = verifyAccessToken(header.slice('Bearer '.length));
    return next();
  } catch {
    return next(new AppError('INVALID_TOKEN', 'Authentication token is invalid.', 401));
  }
}
