import { defineModel, oneOf, trimmed } from '../../../db/model.js';

export const AcademicYear = defineModel('AcademicYear', {
  collection: 'academicyears',
  fields: {
    name: trimmed,
    status: oneOf(['planned', 'active', 'closed', 'archived']),
  },
});
