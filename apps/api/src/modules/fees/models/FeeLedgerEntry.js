import { defineModel, json, oneOf, trimmed } from '../../../db/model.js';

export const FeeLedgerEntry = defineModel('FeeLedgerEntry', {
  collection: 'feeledgerentries',
  fields: {
    type: oneOf(['opening_balance', 'charge', 'payment', 'discount', 'waiver', 'adjustment']),
    description: trimmed,
    debit: { min: 0 },
    credit: { min: 0 },
    referenceType: trimmed,
    metadata: json.any({ default: () => ({}) }),
  },
});
