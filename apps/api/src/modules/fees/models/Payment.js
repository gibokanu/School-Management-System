import { CURRENCY_VALUES } from '@ssms/shared';

import { defineModel, oneOf, trimmed } from '../../../db/model.js';

export const Payment = defineModel('Payment', {
  collection: 'payments',
  fields: {
    amount: { min: 0 },
    currency: oneOf(CURRENCY_VALUES),
    method: oneOf(['cash', 'bank', 'mobile_money', 'scholarship', 'adjustment']),
    reference: trimmed,
    idempotencyKey: trimmed,
    status: oneOf(['posted']),
  },
});
