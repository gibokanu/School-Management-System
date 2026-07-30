import { CAPABILITIES } from '@ssms/shared';

export const academicPolicies = Object.freeze({
  academicYears: {
    create: CAPABILITIES.ACADEMIC_YEAR_CREATE,
    update: CAPABILITIES.ACADEMIC_YEAR_UPDATE,
    activate: CAPABILITIES.ACADEMIC_YEAR_ACTIVATE,
  },
  terms: {
    create: CAPABILITIES.TERM_CREATE,
    update: CAPABILITIES.TERM_UPDATE,
    activate: CAPABILITIES.TERM_ACTIVATE,
  },
  classLevels: {
    create: CAPABILITIES.CLASS_LEVEL_CREATE,
    update: CAPABILITIES.CLASS_LEVEL_UPDATE,
  },
  streams: {
    create: CAPABILITIES.STREAM_CREATE,
    update: CAPABILITIES.STREAM_UPDATE,
  },
  subjects: {
    create: CAPABILITIES.SUBJECT_CREATE,
    update: CAPABILITIES.SUBJECT_UPDATE,
  },
  gradingScales: {
    manage: CAPABILITIES.GRADING_SCALE_MANAGE,
  },
  assessmentConfigurations: {
    manage: CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
  },
});
