import { CAPABILITIES } from '@ssms/shared';

export const peoplePolicies = Object.freeze({
  students: {
    read: CAPABILITIES.STUDENT_READ,
    create: CAPABILITIES.STUDENT_CREATE,
    update: CAPABILITIES.STUDENT_UPDATE,
    archive: CAPABILITIES.STUDENT_ARCHIVE,
  },
  guardians: {
    read: CAPABILITIES.STUDENT_READ,
    create: CAPABILITIES.STUDENT_CREATE,
    update: CAPABILITIES.STUDENT_UPDATE,
  },
});
