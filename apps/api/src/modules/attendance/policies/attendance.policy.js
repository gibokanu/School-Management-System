import { CAPABILITIES } from '@ssms/shared';

export const attendancePolicies = Object.freeze({
  read: CAPABILITIES.ATTENDANCE_READ,
  record: CAPABILITIES.ATTENDANCE_RECORD,
  correct: CAPABILITIES.ATTENDANCE_CORRECT,
});
