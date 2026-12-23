import { defineModel, oneOf } from '../../../db/model.js';

export const TeachingAssignment = defineModel('TeachingAssignment', {
  collection: 'teachingassignments',
  fields: { status: oneOf(['active', 'archived']) },
});
