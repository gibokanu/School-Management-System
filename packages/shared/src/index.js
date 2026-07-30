import { z } from 'zod';

export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  SCHOOL_ADMIN: 'school_admin',
  HEADTEACHER: 'headteacher',
  REGISTRAR: 'registrar',
  BURSAR_CASHIER: 'bursar_cashier',
  ACADEMIC_ADMIN: 'academic_admin',
  TEACHER: 'teacher',
  CLASS_TEACHER: 'class_teacher',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

export const CAPABILITIES = Object.freeze({
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DISABLE: 'user:disable',
  ROLE_ASSIGN: 'role:assign',
  SCHOOL_READ: 'school:read',
  SCHOOL_UPDATE: 'school:update',
  ACADEMIC_YEAR_CREATE: 'academic-year:create',
  ACADEMIC_YEAR_UPDATE: 'academic-year:update',
  ACADEMIC_YEAR_ACTIVATE: 'academic-year:activate',
  TERM_CREATE: 'term:create',
  TERM_UPDATE: 'term:update',
  TERM_ACTIVATE: 'term:activate',
  CLASS_LEVEL_CREATE: 'class-level:create',
  CLASS_LEVEL_UPDATE: 'class-level:update',
  STREAM_CREATE: 'stream:create',
  STREAM_UPDATE: 'stream:update',
  SUBJECT_CREATE: 'subject:create',
  SUBJECT_UPDATE: 'subject:update',
  GRADING_SCALE_MANAGE: 'grading-scale:manage',
  ASSESSMENT_CONFIG_MANAGE: 'assessment-config:manage',
  RECEIPT_SETTINGS_MANAGE: 'receipt-settings:manage',
  REPORT_CARD_SETTINGS_MANAGE: 'report-card-settings:manage',
  STUDENT_READ: 'student:read',
  STUDENT_CREATE: 'student:create',
  STUDENT_UPDATE: 'student:update',
  STUDENT_ARCHIVE: 'student:archive',
  ATTENDANCE_RECORD: 'attendance:record',
  PAYMENT_RECORD: 'payment:record',
  PAYMENT_VOID: 'payment:void',
  RESULT_SUBMIT: 'result:submit',
  RESULT_APPROVE: 'result:approve',
  RESULT_REOPEN: 'result:reopen',
  REPORT_CARD_GENERATE: 'report-card:generate',
  PROMOTION_COMMIT: 'promotion:commit',
  AUDIT_LOG_VIEW: 'audit-log:view',
});

export const CAPABILITY_VALUES = Object.freeze(Object.values(CAPABILITIES));

export const ROLE_CAPABILITIES = Object.freeze({
  [ROLES.SUPER_ADMIN]: CAPABILITY_VALUES,
  [ROLES.SCHOOL_ADMIN]: [
    CAPABILITIES.USER_CREATE,
    CAPABILITIES.USER_READ,
    CAPABILITIES.USER_UPDATE,
    CAPABILITIES.USER_DISABLE,
    CAPABILITIES.ROLE_ASSIGN,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.SCHOOL_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_CREATE,
    CAPABILITIES.ACADEMIC_YEAR_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_ACTIVATE,
    CAPABILITIES.TERM_CREATE,
    CAPABILITIES.TERM_UPDATE,
    CAPABILITIES.TERM_ACTIVATE,
    CAPABILITIES.CLASS_LEVEL_CREATE,
    CAPABILITIES.CLASS_LEVEL_UPDATE,
    CAPABILITIES.STREAM_CREATE,
    CAPABILITIES.STREAM_UPDATE,
    CAPABILITIES.SUBJECT_CREATE,
    CAPABILITIES.SUBJECT_UPDATE,
    CAPABILITIES.GRADING_SCALE_MANAGE,
    CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
    CAPABILITIES.RECEIPT_SETTINGS_MANAGE,
    CAPABILITIES.REPORT_CARD_SETTINGS_MANAGE,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_CREATE,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.STUDENT_ARCHIVE,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.PAYMENT_RECORD,
    CAPABILITIES.PAYMENT_VOID,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.RESULT_APPROVE,
    CAPABILITIES.RESULT_REOPEN,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.PROMOTION_COMMIT,
    CAPABILITIES.AUDIT_LOG_VIEW,
  ],
  [ROLES.HEADTEACHER]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ACADEMIC_YEAR_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_ACTIVATE,
    CAPABILITIES.TERM_UPDATE,
    CAPABILITIES.TERM_ACTIVATE,
    CAPABILITIES.CLASS_LEVEL_UPDATE,
    CAPABILITIES.STREAM_UPDATE,
    CAPABILITIES.SUBJECT_UPDATE,
    CAPABILITIES.GRADING_SCALE_MANAGE,
    CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.STUDENT_ARCHIVE,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.RESULT_APPROVE,
    CAPABILITIES.RESULT_REOPEN,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.PROMOTION_COMMIT,
    CAPABILITIES.AUDIT_LOG_VIEW,
  ],
  [ROLES.REGISTRAR]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_CREATE,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.REPORT_CARD_GENERATE,
  ],
  [ROLES.BURSAR_CASHIER]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.PAYMENT_RECORD,
    CAPABILITIES.PAYMENT_VOID,
  ],
  [ROLES.ACADEMIC_ADMIN]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ACADEMIC_YEAR_CREATE,
    CAPABILITIES.ACADEMIC_YEAR_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_ACTIVATE,
    CAPABILITIES.TERM_CREATE,
    CAPABILITIES.TERM_UPDATE,
    CAPABILITIES.TERM_ACTIVATE,
    CAPABILITIES.CLASS_LEVEL_CREATE,
    CAPABILITIES.CLASS_LEVEL_UPDATE,
    CAPABILITIES.STREAM_CREATE,
    CAPABILITIES.STREAM_UPDATE,
    CAPABILITIES.SUBJECT_CREATE,
    CAPABILITIES.SUBJECT_UPDATE,
    CAPABILITIES.GRADING_SCALE_MANAGE,
    CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.RESULT_APPROVE,
    CAPABILITIES.RESULT_REOPEN,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.PROMOTION_COMMIT,
  ],
  [ROLES.TEACHER]: [
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.RESULT_SUBMIT,
  ],
  [ROLES.CLASS_TEACHER]: [
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.REPORT_CARD_GENERATE,
  ],
});

export const CURRENCIES = Object.freeze({
  SSP: 'SSP',
  USD: 'USD',
});

export const CURRENCY_VALUES = Object.freeze(Object.values(CURRENCIES));

export const COMMON_STATUSES = Object.freeze({
  ACTIVE: 'active',
  DISABLED: 'disabled',
  ARCHIVED: 'archived',
  PENDING: 'pending',
});

export const RESULT_STATUSES = Object.freeze({
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  RETURNED: 'returned',
  APPROVED: 'approved',
  LOCKED: 'locked',
  RELEASED: 'released',
  REOPENED: 'reopened',
});

export const apiSuccessSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
  meta: z.unknown().nullable().default(null),
  error: z.null(),
});

export const fieldErrorSchema = z.object({
  field: z.string(),
  code: z.string(),
  message: z.string(),
});

export const apiErrorSchema = z.object({
  success: z.literal(false),
  data: z.null(),
  meta: z.null(),
  error: z.object({
    code: z.string(),
    message: z.string(),
    fieldErrors: z.array(fieldErrorSchema).optional(),
  }),
});

export const roleSchema = z.enum(ROLE_VALUES);
export const capabilitySchema = z.enum(CAPABILITY_VALUES);
export const currencySchema = z.enum(CURRENCY_VALUES);

export function isValidRole(value) {
  return ROLE_VALUES.includes(value);
}

export function isValidCapability(value) {
  return CAPABILITY_VALUES.includes(value);
}

export function hasCapability(userCapabilities = [], capability) {
  return Array.isArray(userCapabilities) && userCapabilities.includes(capability);
}

export function getCapabilitiesForRole(role) {
  return ROLE_CAPABILITIES[role] ?? [];
}

export function roleHasCapability(role, capability) {
  return hasCapability(getCapabilitiesForRole(role), capability);
}

export function hasRole(userRole, allowedRoles = []) {
  return allowedRoles.includes(userRole);
}
