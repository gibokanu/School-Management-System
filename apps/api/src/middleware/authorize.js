import { hasCapability } from '@ssms/shared';

import { AppError } from '../utils/app-error.js';

export function authorize(requiredCapability) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('AUTHENTICATION_REQUIRED', 'Authentication token is required.', 401));
    }

    if (!hasCapability(req.user.capabilities, requiredCapability)) {
      return next(new AppError('FORBIDDEN', 'You do not have permission to perform this action.', 403));
    }

    return next();
  };
}
