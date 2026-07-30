import { CAPABILITIES } from '@ssms/shared';

export const financePolicies = Object.freeze({
  fees: {
    read: CAPABILITIES.FINANCE_REPORTS,
    create: CAPABILITIES.FEE_CREATE,
    update: CAPABILITIES.FEE_UPDATE,
  },
  accounts: {
    read: CAPABILITIES.FINANCE_REPORTS,
  },
  payments: {
    create: CAPABILITIES.PAYMENT_CREATE,
  },
  receipts: {
    read: CAPABILITIES.RECEIPT_VIEW,
  },
  reports: {
    read: CAPABILITIES.FINANCE_REPORTS,
  },
  adjustments: {
    create: CAPABILITIES.FINANCE_ADJUSTMENT_CREATE,
  },
  waivers: {
    approve: CAPABILITIES.WAIVER_APPROVE,
  },
});
