import { defineModel, json, oneOf, ref } from '../../../db/model.js';

export const MarkRecord = defineModel('MarkRecord', {
  collection: 'markrecords',
  fields: {
    studentId: ref('Student'),
    components: json.list(
      json.object({
        code: json.text({ required: true, uppercase: true }),
        rawScore: json.number({ min: 0 }),
        status: json.text({
          enum: ['scored', 'missing', 'absent', 'exempt'],
          default: 'scored',
        }),
        note: json.text(),
      }),
    ),
    status: oneOf(['draft', 'submitted']),
    corrections: json.list(
      json.object({
        correctedBy: json.id({ required: true }),
        correctedAt: json.date({ default: () => new Date() }),
        reason: json.text({ required: true }),
        before: json.any({ required: true }),
        after: json.any({ required: true }),
      }),
      { default: () => [] },
    ),
  },
});
