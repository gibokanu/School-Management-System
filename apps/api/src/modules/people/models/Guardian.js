import { defineModel, json, lowerText, oneOf, trimmed } from '../../../db/model.js';

export const Guardian = defineModel('Guardian', {
  collection: 'guardians',
  fields: {
    firstName: trimmed,
    middleName: trimmed,
    lastName: trimmed,
    relationship: oneOf(['father', 'mother', 'guardian', 'relative', 'sponsor', 'other']),
    phone: trimmed,
    alternatePhone: trimmed,
    email: lowerText,
    occupation: trimmed,
    address: json.object({
      state: json.text(),
      county: json.text(),
      payam: json.text(),
      boma: json.text(),
      landmark: json.text(),
    }),
    status: oneOf(['active', 'archived']),
  },
});
