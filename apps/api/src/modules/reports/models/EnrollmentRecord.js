import { defineModel, oneOf } from '../../../db/model.js';

export const EnrollmentRecord = defineModel('EnrollmentRecord', {
  collection: 'enrollmentrecords',
  fields: { decision: oneOf(['promote', 'repeat', 'conditional', 'graduate']), status: oneOf(['active', 'historical']) },
});
