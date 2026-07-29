import { hasCapability } from '@ssms/shared';

import { AUDIT_ACTIONS, recordAuditEvent } from '../services/audit.service.js';
import { AppError } from '../utils/app-error.js';
import { getRequestContext } from '../utils/request-context.js';

export function authorize(requiredCapability) {
  return async (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError('AUTHENTICATION_REQUIRED', 'Authentication token is required.', 401),
      );
    }

    if (!hasCapability(req.user.capabilities, requiredCapability)) {
      await recordAuditEvent({
        schoolId: req.user.schoolId,
        actorId: req.user.sub,
        action: AUDIT_ACTIONS.AUTHORIZATION_DENIED,
        entityType: 'Authorization',
        reason: `Missing capability: ${requiredCapability}`,
        ...getRequestContext(req),
      });
      return next(
        new AppError('FORBIDDEN', 'You do not have permission to perform this action.', 403),
      );
    }

    return next();
  };
}
