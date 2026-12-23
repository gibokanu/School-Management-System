import { defineModel, oneOf, trimmed, upperCode } from '../../../db/model.js';

export const Stream = defineModel('Stream', {
  collection: 'streams',
  fields: {
    name: trimmed,
    code: upperCode,
    capacity: { min: 1 },
    status: oneOf(['active', 'archived']),
  },
});
