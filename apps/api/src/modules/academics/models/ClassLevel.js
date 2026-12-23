import { defineModel, oneOf, trimmed, upperCode } from '../../../db/model.js';

export const ClassLevel = defineModel('ClassLevel', {
  collection: 'classlevels',
  fields: { name: trimmed, code: upperCode, status: oneOf(['active', 'archived']) },
});
