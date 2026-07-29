import { describe, expect, it } from 'vitest';

import {
  CAPABILITIES,
  CURRENCIES,
  ROLES,
  apiErrorSchema,
  apiSuccessSchema,
  hasCapability,
  isValidRole,
} from './index.js';

describe('shared constants and schemas', () => {
  it('exposes canonical roles and capabilities', () => {
    expect(ROLES.SCHOOL_ADMIN).toBe('school_admin');
    expect(CAPABILITIES.PAYMENT_VOID).toBe('payment:void');
    expect(CURRENCIES.SSP).toBe('SSP');
  });

  it('validates role and capability helpers', () => {
    expect(isValidRole('registrar')).toBe(true);
    expect(isValidRole('data_clerk')).toBe(false);
    expect(hasCapability(['student:create'], 'student:create')).toBe(true);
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
