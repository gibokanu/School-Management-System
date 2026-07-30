import { ROLES, getCapabilitiesForRole } from '@ssms/shared';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { School } from '../src/models/School.js';
import { User } from '../src/models/User.js';
import { ClassLevel } from '../src/modules/academics/models/ClassLevel.js';
import { Stream } from '../src/modules/academics/models/Stream.js';
import { Guardian } from '../src/modules/people/models/Guardian.js';
import { Student } from '../src/modules/people/models/Student.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;
const app = createApp();

async function createSchool(code = 'JDSS') {
  return School.create({ name: `${code} Secondary School`, code, normalizedCode: code });
}

async function createUser({ school, role = ROLES.REGISTRAR, email = 'registrar@example.com' }) {
  return User.create({
    schoolId: school._id,
    fullName: 'Registrar User',
    email,
    role,
    capabilities: getCapabilitiesForRole(role),
    passwordHash: await hashPassword('ValidPass123'),
  });
}

async function auth(role = ROLES.REGISTRAR, schoolCode = 'JDSS', email = 'registrar@example.com') {
  const school = await createSchool(schoolCode);
  await createUser({ school, role, email });
  const agent = request.agent(app);
  const login = await agent.post('/api/v1/auth/login').send({ email, password: 'ValidPass123' });
  return { agent, token: login.body.data.accessToken, school };
}

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

async function setupClassAndStream(agent, token) {
  const classList = await agent.get('/api/v1/class-levels').set(bearer(token));
  const classLevelId = classList.body.data.classLevels[0].id;
  const stream = await agent
    .post('/api/v1/streams')
    .set(bearer(token))
    .send({ classLevelId, name: 'A', code: 'A' });
  return { classLevelId, streamId: stream.body.data.stream.id };
}

function admissionPayload(overrides = {}) {
  return {
    admissionNumber: 'ADM-001',
    firstName: 'Ayen',
    lastName: 'Deng',
    gender: 'female',
    dateOfBirth: '2011-05-12',
    guardians: [
      {
        firstName: 'Deng',
        lastName: 'Akol',
        relationship: 'father',
        phone: '+211912345678',
      },
    ],
    ...overrides,
  };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([
    School.init(),
    User.init(),
    ClassLevel.init(),
    Stream.init(),
    Guardian.init(),
    Student.init(),
    AuditLog.init(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    School.deleteMany({}),
    User.deleteMany({}),
    ClassLevel.deleteMany({}),
    Stream.deleteMany({}),
    Guardian.deleteMany({}),
    Student.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('people admissions and records', () => {
  it('admits a student with a guardian and audits the admission', async () => {
    const { agent, token } = await auth(ROLES.SCHOOL_ADMIN);
    const placement = await setupClassAndStream(agent, token);
    const response = await agent
      .post('/api/v1/students/admissions')
      .set(bearer(token))
      .send(admissionPayload(placement));

    expect(response.status).toBe(201);
    expect(response.body.data.student.admissionNumber).toBe('ADM-001');
    expect(await Guardian.countDocuments({ schoolId: response.body.data.student.schoolId })).toBe(
      1,
    );
    expect(await AuditLog.countDocuments({ action: 'STUDENT_ADMITTED' })).toBe(1);
    expect(await AuditLog.countDocuments({ action: 'GUARDIAN_CREATED' })).toBe(1);
  });

  it('rejects admissions without a guardian and duplicate admission numbers', async () => {
    const { agent, token } = await auth(ROLES.SCHOOL_ADMIN);
    const placement = await setupClassAndStream(agent, token);
    const missingGuardian = await agent
      .post('/api/v1/students/admissions')
      .set(bearer(token))
      .send(admissionPayload({ ...placement, guardians: [] }));
    expect(missingGuardian.status).toBe(400);

    await agent
      .post('/api/v1/students/admissions')
      .set(bearer(token))
      .send(admissionPayload(placement));
    const duplicate = await agent
      .post('/api/v1/students/admissions')
      .set(bearer(token))
      .send(admissionPayload(placement));
    expect(duplicate.status).toBe(409);
  });

  it('validates that stream belongs to the selected class level', async () => {
    const { agent, token } = await auth(ROLES.SCHOOL_ADMIN);
    const classList = await agent.get('/api/v1/class-levels').set(bearer(token));
    const firstClassLevelId = classList.body.data.classLevels[0].id;
    const secondClassLevelId = classList.body.data.classLevels[1].id;
    const stream = await agent
      .post('/api/v1/streams')
      .set(bearer(token))
      .send({ classLevelId: firstClassLevelId, name: 'A', code: 'A' });
    const response = await agent
      .post('/api/v1/students/admissions')
      .set(bearer(token))
      .send(
        admissionPayload({
          classLevelId: secondClassLevelId,
          streamId: stream.body.data.stream.id,
        }),
      );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('STREAM_CLASS_MISMATCH');
  });

  it('lists, updates and archives students through lifecycle endpoints', async () => {
    const { agent, token } = await auth(ROLES.SCHOOL_ADMIN);
    const placement = await setupClassAndStream(agent, token);
    const admitted = await agent
      .post('/api/v1/students/admissions')
      .set(bearer(token))
      .send(admissionPayload(placement));
    const studentId = admitted.body.data.student.id;

    const list = await agent.get('/api/v1/students').set(bearer(token));
    expect(list.body.data.students).toHaveLength(1);

    const updated = await agent
      .patch(`/api/v1/students/${studentId}`)
      .set(bearer(token))
      .send({ previousSchool: 'Malakia Basic School' });
    expect(updated.body.data.student.previousSchool).toBe('Malakia Basic School');

    const archived = await agent.post(`/api/v1/students/${studentId}/archive`).set(bearer(token));
    expect(archived.body.data.student.status).toBe('archived');
    expect(await AuditLog.countDocuments({ action: 'STUDENT_ARCHIVED' })).toBe(1);
  });

  it('enforces school isolation and role permissions', async () => {
    const first = await auth(ROLES.SCHOOL_ADMIN, 'FIRST', 'first@example.com');
    const placement = await setupClassAndStream(first.agent, first.token);
    const admitted = await first.agent
      .post('/api/v1/students/admissions')
      .set(bearer(first.token))
      .send(admissionPayload(placement));

    const second = await auth(ROLES.SCHOOL_ADMIN, 'SECOND', 'second@example.com');
    const hidden = await second.agent
      .get(`/api/v1/students/${admitted.body.data.student.id}`)
      .set(bearer(second.token));
    expect(hidden.status).toBe(404);

    const teacher = await auth(ROLES.TEACHER, 'TEACH', 'teacher@example.com');
    const denied = await teacher.agent.get('/api/v1/students').set(bearer(teacher.token));
    expect(denied.status).toBe(403);
  });
});
