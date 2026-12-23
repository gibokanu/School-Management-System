import { defineModel, json, oneOf, trimmed } from '../../../db/model.js';

export const OperationalEvent = defineModel('OperationalEvent', {
  collection: 'operationalevents',
  fields: {
    severity: oneOf(['info', 'warning', 'critical']),
    category: trimmed,
    message: trimmed,
    metadata: json.any({ default: () => ({}) }),
  },
});
