import { SCHOOL_HOUSE_NAMES } from '@ssms/shared';

import { defineModel, json, oneOf, ref, trimmed } from '../../../db/model.js';

export const Student = defineModel('Student', {
  collection: 'students',
  fields: {
    admissionNumber: trimmed,
    firstName: trimmed,
    middleName: trimmed,
    lastName: trimmed,
    gender: oneOf(['female', 'male']),
    house: oneOf(SCHOOL_HOUSE_NAMES, { trim: true }),
    guardianIds: ref('Guardian'),
    status: oneOf(['active', 'pending', 'withdrawn', 'transferred', 'graduated', 'archived']),
    previousSchool: trimmed,
    religion: trimmed,
    nationality: trimmed,
    address: json.object({
      state: json.text(),
      county: json.text(),
      payam: json.text(),
      boma: json.text(),
      landmark: json.text(),
    }),
    medicalNotes: trimmed,
    photoUrl: trimmed,
  },
});
