import { CAPABILITIES } from '@ssms/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createApp } from '../src/app.js';
import { validateEnv } from '../src/config/env.js';
import { authenticate } from '../src/middleware/authenticate.js';
import { authorize } from '../src/middleware/authorize.js';
import { hashPassword, comparePassword } from '../src/utils/password.js';
import { signAccessToken, verifyAccessToken } from '../src/utils/jwt.js';
import { errorResponse, validationErrorResponse } from '../src/utils/responses.js';

const app = createApp();

describe('api foundation', () => {
  it('health endpoint returns 200', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: { status: 'ok' },
      meta: {},
      error: null,
    });
  });

  it('readiness endpoint returns the expected envelope', async () => {
    const response = await request(app).get('/api/v1/readiness');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ready');
    expect(response.body.error).toBeNull();
  });

  it('environment validation rejects missing required variables', () => {
    expect(() => validateEnv({ NODE_ENV: 'test' })).toThrow();
  });

  it('signs and verifies JWT access tokens', () => {
    const token = signAccessToken({ sub: 'user-1', capabilities: [CAPABILITIES.AUDIT_LOG_VIEW] });
    expect(verifyAccessToken(token).sub).toBe('user-1');
  });

  it('hashes and compares passwords', async () => {
    const hash = await hashPassword('correct horse battery staple');
    expect(hash).not.toBe('correct horse battery staple');
    await expect(comparePassword('correct horse battery staple', hash)).resolves.toBe(true);
  });

  it('authentication middleware rejects missing token', () => {
    const req = { get: () => undefined };
    const next = (error) => {
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('AUTHENTICATION_REQUIRED');
    };

    authenticate(req, {}, next);
  });

  it('RBAC middleware allows and denies capabilities correctly', () => {
    const allowedReq = { user: { capabilities: [CAPABILITIES.STUDENT_CREATE] } };
    const deniedReq = { user: { capabilities: [] } };
    const res = {};

    authorize(CAPABILITIES.STUDENT_CREATE)(allowedReq, res, (error) => {
      expect(error).toBeUndefined();
    });

    authorize(CAPABILITIES.STUDENT_CREATE)(deniedReq, res, (error) => {
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe('FORBIDDEN');
    });
  });

  it('creates the standard error envelope', () => {
    expect(errorResponse({ code: 'NOT_FOUND', message: 'Missing.' })).toEqual({
      success: false,
      data: null,
      meta: null,
      error: { code: 'NOT_FOUND', message: 'Missing.' },
    });
  });

  it('creates the validation error envelope', () => {
    const schema = z.object({ name: z.string().min(1) });
    const result = schema.safeParse({ name: '' });

    expect(validationErrorResponse(result.error)).toMatchObject({
      success: false,
      data: null,
      meta: null,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'One or more fields are invalid.',
      },
    });
  });

  it('unknown API route returns 404 envelope', async () => {
    const response = await request(app).get('/api/v1/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
