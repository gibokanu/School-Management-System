import { describe, expect, it } from 'vitest';

import {
  CAPABILITIES,
  CAPABILITY_VALUES,
  CURRENCIES,
  ROLE_CAPABILITIES,
  ROLE_VALUES,
  ROLES,
  SCHOOL_HOUSE_NAMES,
  SCHOOL_HOUSES,
  SCHOOL_PROFILE,
  SCHOOL_TIMELINE,
  apiErrorSchema,
  apiSuccessSchema,
  getCapabilitiesForRole,
  hasCapability,
  isValidRole,
  roleHasCapability,
} from './index.js';

describe('shared constants and schemas', () => {
  it('exposes canonical roles and capabilities', () => {
    expect(ROLES.SCHOOL_ADMIN).toBe('school_admin');
    expect(CAPABILITIES.PAYMENT_VOID).toBe('payment:void');
    expect(CAPABILITIES.ACADEMIC_YEAR_CREATE).toBe('academic-year:create');
    expect(CAPABILITIES.RECEIPT_SETTINGS_MANAGE).toBe('receipt-settings:manage');
    expect(CAPABILITIES.STUDENT_READ).toBe('student:read');
    expect(CAPABILITIES.STUDENT_ARCHIVE).toBe('student:archive');
    expect(CAPABILITIES.ATTENDANCE_READ).toBe('attendance:read');
    expect(CAPABILITIES.ATTENDANCE_CORRECT).toBe('attendance:correct');
    expect(CAPABILITIES.FEE_CREATE).toBe('fee:create');
    expect(CAPABILITIES.PAYMENT_CREATE).toBe('payment:create');
    expect(CAPABILITIES.RECEIPT_VIEW).toBe('receipt:view');
    expect(CAPABILITIES.MARKS_ENTER).toBe('marks:enter');
    expect(CAPABILITIES.TEACHING_ASSIGNMENT_MANAGE).toBe('teaching-assignment:manage');
    expect(CAPABILITIES.RESULT_REVIEW).toBe('result:review');
    expect(CAPABILITIES.RESULT_RELEASE).toBe('result:release');
    expect(CAPABILITIES.REPORT_CARD_VIEW).toBe('reportcard:view');
    expect(CAPABILITIES.PROMOTION_EXECUTE).toBe('promotion:execute');
    expect(CAPABILITIES.REPORT_EXPORT).toBe('report:export');
    expect(CAPABILITIES.PLATFORM_ADMIN).toBe('platform:admin');
    expect(CAPABILITIES.BACKUP_MANAGE).toBe('backup:manage');
    expect(CURRENCIES.SLE).toBe('SLE');
    expect(CURRENCIES.SSP).toBe('SSP');
    expect(new Set(ROLE_VALUES).size).toBe(ROLE_VALUES.length);
    expect(new Set(CAPABILITY_VALUES).size).toBe(CAPABILITY_VALUES.length);
  });

  it('validates role and capability helpers', () => {
    expect(isValidRole('registrar')).toBe(true);
    expect(isValidRole('data_clerk')).toBe(false);
    expect(hasCapability(['student:create'], 'student:create')).toBe(true);
    expect(ROLE_CAPABILITIES[ROLES.SUPER_ADMIN]).toEqual(CAPABILITY_VALUES);
    expect(getCapabilitiesForRole(ROLES.SCHOOL_ADMIN)).toContain(CAPABILITIES.USER_CREATE);
    expect(getCapabilitiesForRole(ROLES.REGISTRAR)).toContain(CAPABILITIES.STUDENT_READ);
    expect(getCapabilitiesForRole(ROLES.REGISTRAR)).toContain(CAPABILITIES.STUDENT_CREATE);
    expect(getCapabilitiesForRole(ROLES.TEACHER)).toContain(CAPABILITIES.ATTENDANCE_RECORD);
    expect(getCapabilitiesForRole(ROLES.TEACHER)).toContain(CAPABILITIES.MARKS_ENTER);
    expect(getCapabilitiesForRole(ROLES.TEACHER)).toContain(CAPABILITIES.REPORT_CARD_VIEW);
    expect(getCapabilitiesForRole(ROLES.FINANCE_MANAGER)).toContain(CAPABILITIES.WAIVER_APPROVE);
    expect(getCapabilitiesForRole(ROLES.ACADEMIC_ADMIN)).toContain(CAPABILITIES.RESULT_RELEASE);
    expect(getCapabilitiesForRole(ROLES.ACADEMIC_ADMIN)).toContain(CAPABILITIES.PROMOTION_EXECUTE);
    expect(getCapabilitiesForRole(ROLES.CASHIER)).toContain(CAPABILITIES.PAYMENT_CREATE);
    expect(getCapabilitiesForRole(ROLES.SCHOOL_ADMIN)).toContain(
      CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
    );
    expect(getCapabilitiesForRole(ROLES.ACADEMIC_ADMIN)).toContain(CAPABILITIES.TERM_ACTIVATE);
    expect(getCapabilitiesForRole(ROLES.BURSAR_CASHIER)).not.toContain(CAPABILITIES.STREAM_CREATE);
    expect(getCapabilitiesForRole(ROLES.SCHOOL_ADMIN)).toContain(CAPABILITIES.PLATFORM_ADMIN);
    expect(getCapabilitiesForRole(ROLES.SCHOOL_ADMIN)).toContain(CAPABILITIES.BACKUP_MANAGE);
    expect(getCapabilitiesForRole(ROLES.TEACHER)).toContain(CAPABILITIES.DASHBOARD_VIEW);
    expect(roleHasCapability(ROLES.TEACHER, CAPABILITIES.PAYMENT_RECORD)).toBe(false);
  });

  it('exposes the MBHS school profile, houses and heritage data', () => {
    expect(SCHOOL_PROFILE.foundedYear).toBe(1874);
    expect(SCHOOL_PROFILE.foundedDate).toBe('1874-04-06');
    expect(SCHOOL_HOUSE_NAMES).toEqual(['Swindale', 'Valcacell', 'Alpha', 'Miezal']);
    expect(SCHOOL_HOUSES.map((house) => house.color)).toEqual([
      'Red',
      'Blue',
      'Yellow',
      'Green',
    ]);
    expect(SCHOOL_TIMELINE[0].year).toBe('1871');
    expect(SCHOOL_TIMELINE.at(-1).year).toBe('2024');
  });

  it('validates response envelopes', () => {
    expect(apiSuccessSchema.parse({ success: true, data: {}, meta: {}, error: null })).toBeTruthy();
    expect(
      apiErrorSchema.parse({
        success: false,
        data: null,
        meta: null,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid.', fieldErrors: [] },
      }),
    ).toBeTruthy();
  });
});
