import { CURRENCY_VALUES } from '@ssms/shared';

import { defineModel, oneOf, upperCode } from '../../../db/model.js';

export const Receipt = defineModel('Receipt', {
  collection: 'receipts',
  fields: {
    receiptNumber: upperCode,
    amount: { min: 0 },
    currency: oneOf(CURRENCY_VALUES),
  },
});
