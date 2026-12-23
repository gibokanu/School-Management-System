import { defineModel, json, oneOf, trimmed } from '../../../db/model.js';

export const GradingScale = defineModel('GradingScale', {
  collection: 'gradingscales',
  fields: {
    name: trimmed,
    description: trimmed,
    bands: json.list(
      json.object({
        min: json.number({ required: true }),
        max: json.number({ required: true }),
        grade: json.text({ required: true }),
        remark: json.text({ required: true }),
        points: json.number(),
      }),
    ),
    status: oneOf(['draft', 'active', 'archived']),
  },
});
