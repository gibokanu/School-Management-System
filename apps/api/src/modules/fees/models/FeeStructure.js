import { CURRENCY_VALUES } from '@ssms/shared';

import { defineModel, json, oneOf, trimmed } from '../../../db/model.js';
import { newId } from '../../../db/object-id.js';

export const FeeStructure = defineModel('FeeStructure', {
  collection: 'feestructures',
  fields: {
    name: trimmed,
    currency: oneOf(CURRENCY_VALUES),
    items: json.list(
      json.object({
        _id: json.id({ default: newId }),
        name: json.text({ required: true }),
        category: json.text({
          required: true,
          enum: [
            'tuition',
            'registration',
            'examination',
            'pta',
            'laboratory',
            'library',
            'boarding',
            'transport',
            'custom',
          ],
        }),
        amount: json.number({ type: 'Decimal', required: true, min: 0 }),
        optional: json.bool({ default: false }),
        chargeType: json.text({ enum: ['one_time', 'recurring'], default: 'one_time' }),
      }),
      { default: () => [] },
    ),
    status: oneOf(['draft', 'active', 'archived']),
  },
});
