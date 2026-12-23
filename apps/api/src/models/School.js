import { CURRENCY_VALUES, SCHOOL_PROFILE, SECONDARY_CLASS_LEVEL_NAMES } from '@ssms/shared';

import { defineModel, json, lowerText, oneOf, trimmed, upperCode } from '../db/model.js';
import { prisma } from '../db/prisma.js';

const settings = (shape) => json.object(shape, { default: () => ({}) });

export const School = defineModel('School', {
  collection: 'schools',
  fields: {
    name: { trim: true, maxlength: 160 },
    code: upperCode,
    normalizedCode: upperCode,
    logoUrl: trimmed,
    stampUrl: trimmed,
    currency: oneOf(CURRENCY_VALUES),
    defaultCurrency: oneOf(CURRENCY_VALUES),
    phone: trimmed,
    email: lowerText,
    location: json.object({
      state: json.text(),
      county: json.text(),
      payam: json.text(),
      boma: json.text(),
      landmark: json.text(),
    }),
    receiptPrefix: upperCode,
    receiptSettings: settings({
      receiptPrefix: json.text({ uppercase: true, default: SCHOOL_PROFILE.code }),
      receiptPattern: json.text({ default: '{SCHOOL_CODE}-{YEAR}-{TERM}-{SEQUENCE}' }),
      sequencePadding: json.number({ default: 6 }),
      resetPolicy: json.text({ enum: ['never', 'yearly', 'termly'], default: 'yearly' }),
      nextSequence: json.number({ default: 1 }),
      includeSchoolCode: json.bool({ default: true }),
      includeAcademicYear: json.bool({ default: true }),
      includeTerm: json.bool({ default: true }),
    }),
    reportCardSettings: settings({
      showSchoolLogo: json.bool({ default: true }),
      showSchoolStamp: json.bool({ default: true }),
      showAttendance: json.bool({ default: true }),
      showPosition: json.bool({ default: false }),
      showFeeNote: json.bool({ default: false }),
      showClassTeacherComment: json.bool({ default: true }),
      showHeadteacherComment: json.bool({ default: true }),
      showPromotionDecision: json.bool({ default: true }),
      footerText: json.text(),
      signatureLabels: json.list(json.text(), { default: () => [] }),
      formatStatus: json.text({ default: 'pending_pilot_confirmation' }),
    }),
    gradingSettings: json.any({ default: () => ({}) }),
    academicSettings: settings({
      supportedClassLevels: json.list(json.text(), {
        default: () => [...SECONDARY_CLASS_LEVEL_NAMES],
      }),
      numberOfTerms: json.number({ default: 3 }),
      termNames: json.list(json.text(), { default: () => ['Term 1', 'Term 2', 'Term 3'] }),
    }),
    featureFlags: settings({
      reportingExports: json.bool({ default: true }),
      maintenanceMode: json.bool({ default: false }),
      gpa: json.bool({ default: false }),
      ranking: json.bool({ default: true }),
    }),
    maintenanceMode: settings({
      enabled: json.bool({ default: false }),
      message: json.text(),
      scheduledFrom: json.date(),
      scheduledTo: json.date(),
    }),
    platformSettings: settings({
      backupRetentionDays: json.number({ default: 30 }),
      cacheTtlSeconds: json.number({ default: 60 }),
      exportRowLimit: json.number({ default: 10000 }),
    }),
    status: oneOf(['active', 'disabled', 'archived']),
  },
  beforeValidate(school) {
    if (school.code) school.normalizedCode = school.code;
  },
});

/**
 * Atomically reserves the next receipt number for a school. Returns the school
 * as it was before the increment, or null when it does not exist.
 */
export async function reserveReceiptSequence(schoolId) {
  const [reserved] = await prisma.$queryRaw`
    UPDATE "School"
    SET "receiptSettings" = jsonb_set(
      COALESCE("receiptSettings", '{}'::jsonb),
      '{nextSequence}',
      to_jsonb(COALESCE(("receiptSettings"->>'nextSequence')::int, 1) + 1)
    )
    WHERE "id" = ${schoolId}
    RETURNING ("receiptSettings"->>'nextSequence')::int - 1 AS "sequence"`;
  if (!reserved) return null;
  const school = await School.findById(schoolId);
  school.receiptSettings.nextSequence = reserved.sequence;
  return school;
}
