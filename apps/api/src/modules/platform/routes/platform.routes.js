import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import { platformController } from '../controllers/platform.controller.js';
import { platformPolicies } from '../policies/platform.policy.js';

export const platformRouter = express.Router();

platformRouter.use(authenticate);

platformRouter.get(
  '/platform/dashboard',
  authorize(platformPolicies.dashboard),
  platformController.dashboard,
);
platformRouter.get(
  '/platform/reports/:type',
  authorize(platformPolicies.reportRead),
  platformController.report,
);
platformRouter.get(
  '/platform/reports/:type/export',
  authorize(platformPolicies.reportExport),
  platformController.exportReport,
);
platformRouter.get(
  '/platform/config',
  authorize(platformPolicies.admin),
  platformController.config,
);
platformRouter.patch(
  '/platform/config',
  authorize(platformPolicies.admin),
  platformController.updateConfig,
);
platformRouter.get('/platform/audit', authorize(platformPolicies.audit), platformController.audit);
platformRouter.get(
  '/platform/user-activity',
  authorize(platformPolicies.operations),
  platformController.userActivity,
);
platformRouter.get(
  '/platform/events',
  authorize(platformPolicies.operations),
  platformController.events,
);
platformRouter.get(
  '/platform/health',
  authorize(platformPolicies.operations),
  platformController.health,
);
platformRouter.post(
  '/platform/backups',
  authorize(platformPolicies.backup),
  platformController.initiateBackup,
);
platformRouter.get(
  '/platform/backups',
  authorize(platformPolicies.backup),
  platformController.backups,
);
platformRouter.post(
  '/platform/restores',
  authorize(platformPolicies.backup),
  platformController.restore,
);
platformRouter.get(
  '/platform/config/export',
  authorize(platformPolicies.admin),
  platformController.exportConfig,
);
platformRouter.post(
  '/platform/config/import',
  authorize(platformPolicies.admin),
  platformController.importConfig,
);
platformRouter.get(
  '/platform/validation',
  authorize(platformPolicies.admin),
  platformController.validateData,
);
platformRouter.post(
  '/platform/rollover/preview',
  authorize(platformPolicies.admin),
  platformController.rollover,
);
