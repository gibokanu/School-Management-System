import { defineModel, json, oneOf, ref, trimmed } from '../../../db/model.js';

export const StudentResult = defineModel('StudentResult', {
  collection: 'studentresults',
  fields: {
    studentId: ref('Student'),
    subjects: json.list(
      json.object({
        subjectId: json.id({ required: true }),
        subjectName: json.text({ required: true }),
        markRecordId: json.id({ required: true }),
        teacherId: json.id({ required: true }),
        componentMarks: json.list(json.any(), { default: () => [] }),
        finalMark: json.number({ required: true }),
        grade: json.text({ required: true }),
        remark: json.text({ required: true }),
        points: json.number(),
        gradingScaleSnapshot: json.any({ required: true }),
        assessmentConfigurationSnapshot: json.any({ required: true }),
      }),
      { default: () => [] },
    ),
    passStatus: oneOf(['pass', 'fail']),
    promotionEligibility: oneOf(['promote', 'repeat', 'conditional', 'graduate']),
    status: oneOf(['draft', 'submitted', 'reviewed', 'approved', 'released', 'amended']),
    teacherComment: trimmed,
    headteacherComment: trimmed,
    workflowHistory: json.list(
      json.object({
        status: json.text({ required: true }),
        actorId: json.id({ required: true }),
        at: json.date({ default: () => new Date() }),
        comment: json.text(),
      }),
      { default: () => [] },
    ),
  },
});
