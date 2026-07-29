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
  STUDENT_CREATE: 'student:create',
  STUDENT_UPDATE: 'student:update',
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
