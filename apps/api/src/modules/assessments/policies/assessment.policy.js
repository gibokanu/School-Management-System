import { CAPABILITIES } from '@ssms/shared';

export const assessmentPolicies = Object.freeze({
  read: CAPABILITIES.ASSESSMENT_READ,
  define: CAPABILITIES.ASSESSMENT_DEFINE,
  enterMarks: CAPABILITIES.MARKS_ENTER,
  submitMarks: CAPABILITIES.MARKS_SUBMIT,
  correctMarks: CAPABILITIES.MARKS_CORRECT,
  assignments: CAPABILITIES.TEACHING_ASSIGNMENT_MANAGE,
});
