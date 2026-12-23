import { defineModel, oneOf, trimmed } from '../../../db/model.js';

export const Term = defineModel('Term', {
  collection: 'terms',
  fields: {
    name: trimmed,
    status: oneOf(['planned', 'active', 'closed', 'archived']),
  },
});
