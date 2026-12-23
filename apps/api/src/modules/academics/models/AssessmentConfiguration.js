import { defineModel, json, oneOf, trimmed } from '../../../db/model.js';

export const AssessmentConfiguration = defineModel('AssessmentConfiguration', {
  collection: 'assessmentconfigurations',
  fields: {
    name: trimmed,
    components: json.list(
      json.object({
        name: json.text({ required: true }),
        code: json.text({ required: true, uppercase: true }),
        weight: json.number({ required: true }),
        maxScore: json.number({ required: true }),
        order: json.number({ required: true }),
      }),
    ),
    status: oneOf(['draft', 'active', 'archived']),
  },
});
