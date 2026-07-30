import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import { financeController } from '../controllers/finance.controller.js';
import { financePolicies } from '../policies/finance.policy.js';

export const financeRouter = express.Router();

financeRouter.use(authenticate);

financeRouter.get(
  '/finance/fee-structures',
  authorize(financePolicies.fees.read),
  financeController.listFeeStructures,
);
financeRouter.post(
  '/finance/fee-structures',
  authorize(financePolicies.fees.create),
  financeController.createFeeStructure,
);
financeRouter.patch(
  '/finance/fee-structures/:id',
  authorize(financePolicies.fees.update),
  financeController.updateFeeStructure,
);
financeRouter.post(
  '/finance/fee-assignments',
  authorize(financePolicies.fees.create),
  financeController.assignFees,
);
financeRouter.post(
  '/finance/charges',
  authorize(financePolicies.fees.create),
  financeController.createCharge,
);
financeRouter.get(
  '/finance/accounts',
  authorize(financePolicies.accounts.read),
  financeController.accounts,
);
financeRouter.get(
  '/finance/students/:studentId/statement',
  authorize(financePolicies.reports.read),
  financeController.statement,
);
financeRouter.post(
  '/finance/payments',
  authorize(financePolicies.payments.create),
  financeController.payment,
);
financeRouter.get(
  '/finance/receipts',
  authorize(financePolicies.receipts.read),
  financeController.receipts,
);
financeRouter.post(
  '/finance/discounts',
  authorize(financePolicies.waivers.approve),
  financeController.discount,
);
financeRouter.post(
  '/finance/waivers',
  authorize(financePolicies.waivers.approve),
  financeController.waiver,
);
financeRouter.post(
  '/finance/adjustments',
  authorize(financePolicies.adjustments.create),
  financeController.adjustment,
);
financeRouter.get(
  '/finance/dashboard',
  authorize(financePolicies.reports.read),
  financeController.dashboard,
);
financeRouter.get(
  '/finance/reports',
  authorize(financePolicies.reports.read),
  financeController.reports,
);
