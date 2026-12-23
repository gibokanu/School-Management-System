import { defineModel, oneOf, trimmed, upperCode } from '../../../db/model.js';

export const Subject = defineModel('Subject', {
  collection: 'subjects',
  fields: { name: trimmed, code: upperCode, status: oneOf(['active', 'archived']) },
});
