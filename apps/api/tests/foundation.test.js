import { CAPABILITIES, ROLES, getCapabilitiesForRole } from '@ssms/shared';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createApp } from '../src/app.js';
import { validateEnv } from '../src/config/env.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { School } from '../src/models/School.js';
import { User } from '../src/models/User.js';
import { AUDIT_ACTIONS } from '../src/services/audit.service.js';
import { seedSuperAdmin } from '../src/scripts/seed-super-admin.js';
import { comparePassword, hashPassword } from '../src/utils/password.js';
import { signAccessToken, verifyAccessToken } from '../src/utils/jwt.js';
import { errorResponse, validationErrorResponse } from '../src/utils/responses.js';

let mongo;
const app = createApp();

async function createSchool() {
  return School.create({
    name: 'Juba Demo Secondary School',
    code: 'JDSS',
    normalizedCode: 'JDSS',
  });
}

async function createUser({
  school,
  role = ROLES.SCHOOL_ADMIN,
  email = 'admin@example.com',
  status = 'active',
} = {}) {
  return User.create({
    schoolId: school?._id,
    fullName: 'Admin User',
    email,
    role,
    capabilities: getCapabilitiesForRole(role),
    passwordHash: await hashPassword('ValidPass123'),
    status,
  });
}

async function login(agent, email = 'admin@example.com', password = 'ValidPass123') {
  return agent.post('/api/v1/auth/login').send({ email, password });
}

function refreshTokenFrom(response) {
  const cookie = response.headers['set-cookie']?.find((value) => value.startsWith('ssms_refresh='));
  return cookie?.split(';')[0].split('=')[1];
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([School.init(), User.init(), RefreshToken.init(), AuditLog.init()]);
});

beforeEach(async () => {
  await Promise.all([
    School.deleteMany({}),
    User.deleteMany({}),
    RefreshToken.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('api foundation and auth', () => {
  it('health endpoint returns 200', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.version).toBe('1.0.0-rc1');
  });

  it('readiness endpoint reports database readiness', async () => {
    const response = await request(app).get('/api/v1/readiness');
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ready');
    expect(response.body.data.checks.mongo).toBe(true);
  });

  it('environment validation rejects missing required variables', () => {
    expect(() => validateEnv({ NODE_ENV: 'test' })).toThrow();
  });

  it('signs and verifies JWT access tokens', () => {
    const token = signAccessToken({ sub: 'user-1', capabilities: [CAPABILITIES.AUDIT_LOG_VIEW] });
    expect(verifyAccessToken(token).sub).toBe('user-1');
  });

  it('hashes and compares passwords', async () => {
    const hash = await hashPassword('correct horse Battery 1');
    expect(hash).not.toBe('correct horse Battery 1');
    await expect(comparePassword('correct horse Battery 1', hash)).resolves.toBe(true);
  });

  it('creates standard error envelopes', () => {
    expect(errorResponse({ code: 'NOT_FOUND', message: 'Missing.' }).error.code).toBe('NOT_FOUND');
    const schema = z.object({ name: z.string().min(1) });
    const result = schema.safeParse({ name: '' });
    expect(validationErrorResponse(result.error).error.code).toBe('VALIDATION_ERROR');
  });

  it('login succeeds with valid credentials and hides password hashes', async () => {
    const school = await createSchool();
    await createUser({ school });
    const response = await login(request.agent(app));
    expect(response.status).toBe(200);
    expect(response.body.data.accessToken).toBeTruthy();
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.user.role).toBe(ROLES.SCHOOL_ADMIN);
    expect(await AuditLog.countDocuments({ action: AUDIT_ACTIONS.LOGIN_SUCCESS })).toBe(1);
  });

  it('login fails generically for invalid credentials and disabled users', async () => {
    const school = await createSchool();
    await createUser({ school });
    await createUser({ school, email: 'disabled@example.com', status: 'disabled' });
    const badPassword = await login(request.agent(app), 'admin@example.com', 'WrongPassword123');
    const disabled = await login(request.agent(app), 'disabled@example.com');
    expect(badPassword.status).toBe(401);
    expect(disabled.status).toBe(401);
    expect(badPassword.body.error.message).toBe('Invalid email or password.');
    expect(await AuditLog.countDocuments({ action: AUDIT_ACTIONS.LOGIN_FAILED })).toBe(2);
  });

  it('access tokens protect routes and unauthorized capability returns 403', async () => {
    const school = await createSchool();
    await createUser({ school, role: ROLES.TEACHER });
    const agent = request.agent(app);
    const loginResponse = await login(agent);
    const response = await agent
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`)
      .send({
        fullName: 'New User',
        email: 'new@example.com',
        role: ROLES.TEACHER,
        password: 'ValidPass123',
      });
    expect(response.status).toBe(403);
    expect(await AuditLog.countDocuments({ action: AUDIT_ACTIONS.AUTHORIZATION_DENIED })).toBe(1);
  });

  it('refresh token rotates and revoked token reuse revokes the family', async () => {
    const school = await createSchool();
    await createUser({ school });
    const agent = request.agent(app);
    const loginResponse = await login(agent);
    const oldRefreshToken = refreshTokenFrom(loginResponse);
    const firstToken = await RefreshToken.findOne({});
    const refreshed = await agent
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefreshToken });
    expect(refreshed.status).toBe(200);
    const rotated = await RefreshToken.findById(firstToken._id);
    expect(rotated.revokedAt).toBeTruthy();
    const reuse = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefreshToken });
    expect(reuse.status).toBe(401);
    expect(await AuditLog.countDocuments({ action: AUDIT_ACTIONS.TOKEN_REUSE_DETECTED })).toBe(1);
  });

  it('logout and logout-all revoke sessions', async () => {
    const school = await createSchool();
    await createUser({ school });
    const agent = request.agent(app);
    const loginResponse = await login(agent);
    expect(
      (
        await agent
          .post('/api/v1/auth/logout')
          .send({ refreshToken: refreshTokenFrom(loginResponse) })
      ).status,
    ).toBe(200);
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
    await login(agent);
    await login(request.agent(app));
    const logoutAll = await agent
      .post('/api/v1/auth/logout-all')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`);
    expect(logoutAll.status).toBe(200);
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
  });

  it('change password revokes prior sessions', async () => {
    const school = await createSchool();
    await createUser({ school });
    const agent = request.agent(app);
    const loginResponse = await login(agent);
    const response = await agent
      .patch('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`)
      .send({ currentPassword: 'ValidPass123', newPassword: 'AnotherPass123' });
    expect(response.status).toBe(200);
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
    expect(await AuditLog.countDocuments({ action: AUDIT_ACTIONS.PASSWORD_CHANGED })).toBe(1);
  });

  it('administrator can create a permitted user and ordinary user cannot assign roles', async () => {
    const school = await createSchool();
    await createUser({ school });
    const agent = request.agent(app);
    const loginResponse = await login(agent);
    const created = await agent
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`)
      .send({
        fullName: 'Teacher User',
        email: 'teacher@example.com',
        role: ROLES.TEACHER,
        password: 'ValidPass123',
      });
    expect(created.status).toBe(201);
    expect(created.body.data.user.passwordHash).toBeUndefined();

    const teacherAgent = request.agent(app);
    const teacherLogin = await login(teacherAgent, 'teacher@example.com');
    const denied = await teacherAgent
      .patch(`/api/v1/users/${created.body.data.user.id}`)
      .set('Authorization', `Bearer ${teacherLogin.body.data.accessToken}`)
      .send({ role: ROLES.SCHOOL_ADMIN });
    expect(denied.status).toBe(403);
  });

  it('school-context isolation is enforced', async () => {
    const schoolA = await createSchool();
    const schoolB = await School.create({
      name: 'Other School',
      code: 'OTHER',
      normalizedCode: 'OTHER',
    });
    await createUser({ school: schoolA });
    const other = await createUser({ school: schoolB, email: 'other@example.com' });
    const agent = request.agent(app);
    const loginResponse = await login(agent);
    const response = await agent
      .get(`/api/v1/users/${other._id}`)
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`);
    expect(response.status).toBe(403);
  });

  it('super-admin bootstrap is idempotent and audit logs are redacted', async () => {
    const source = {
      BOOTSTRAP_SCHOOL_NAME: 'Bootstrap School',
      BOOTSTRAP_SCHOOL_CODE: 'BOOT',
      BOOTSTRAP_ADMIN_NAME: 'Bootstrap Admin',
      BOOTSTRAP_ADMIN_EMAIL: 'bootstrap@example.com',
      BOOTSTRAP_ADMIN_PASSWORD: 'Bootstrap123',
    };
    expect((await seedSuperAdmin(source)).created).toBe(true);
    expect((await seedSuperAdmin(source)).created).toBe(false);
    expect(await User.countDocuments({ normalizedEmail: 'bootstrap@example.com' })).toBe(1);
    const audit = await AuditLog.findOne({ action: AUDIT_ACTIONS.BOOTSTRAP_ADMIN_CREATED });
    expect(JSON.stringify(audit)).not.toContain('Bootstrap123');
    expect(JSON.stringify(audit)).not.toContain('passwordHash');
  });
});
