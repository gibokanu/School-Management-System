import { defineModel, json, oneOf, ref, trimmed } from '../../../db/model.js';

export const AttendanceRecord = defineModel('AttendanceRecord', {
  collection: 'attendancerecords',
  fields: {
    studentId: ref('Student'),
    status: oneOf(['present', 'absent', 'late', 'excused', 'sick']),
    note: trimmed,
    correctionReason: trimmed,
    corrections: json.list(
      json.object({
        fromStatus: json.text({ required: true }),
        toStatus: json.text({ required: true }),
        reason: json.text({ required: true }),
        correctedBy: json.id({ required: true }),
        correctedAt: json.date({ default: () => new Date() }),
      }),
      { default: () => [] },
    ),
  },
});
