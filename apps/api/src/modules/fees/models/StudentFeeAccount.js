import { CURRENCY_VALUES } from '@ssms/shared';

import { defineModel, oneOf } from '../../../db/model.js';

export const StudentFeeAccount = defineModel('StudentFeeAccount', {
  collection: 'studentfeeaccounts',
  fields: {
    currency: oneOf(CURRENCY_VALUES),
    openingBalance: { min: 0 },
    status: oneOf(['active', 'archived']),
  },
});
