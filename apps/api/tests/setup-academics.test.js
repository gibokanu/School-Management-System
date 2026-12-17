import { ROLES, getCapabilitiesForRole } from '@ssms/shared';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { School } from '../src/models/School.js';
import { User } from '../src/models/User.js';
import { AcademicYear } from '../src/modules/academics/models/AcademicYear.js';
import { AssessmentConfiguration } from '../src/modules/academics/models/AssessmentConfiguration.js';
import { ClassLevel } from '../src/modules/academics/models/ClassLevel.js';
import { GradingScale } from '../src/modules/academics/models/GradingScale.js';
import { Stream } from '../src/modules/academics/models/Stream.js';
import { Subject } from '../src/modules/academics/models/Subject.js';
import { Term } from '../src/modules/academics/models/Term.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;
const app = createApp();

async function createSchool(code = 'JDSS') {
  return School.create({ name: `${code} Secondary School`, code, normalizedCode: code });
}

async function createUser({ school, role = ROLES.SCHOOL_ADMIN, email = 'admin@example.com' }) {
  return User.create({
    schoolId: school._id,
    fullName: 'Setup Admin',
    email,
    role,
    capabilities: getCapabilitiesForRole(role),
    passwordHash: await hashPassword('ValidPass123'),
  });
}

async function auth(role = ROLES.SCHOOL_ADMIN, schoolCode = 'JDSS', email = 'admin@example.com') {
  const school = await createSchool(schoolCode);
  await createUser({ school, role, email });
  const agent = request.agent(app);
  const login = await agent.post('/api/v1/auth/login').send({ email, password: 'ValidPass123' });
  return { agent, token: login.body.data.accessToken, school };
}

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([
    School.init(),
    User.init(),
    AcademicYear.init(),
    Term.init(),
    ClassLevel.init(),
    Stream.init(),
    Subject.init(),
    GradingScale.init(),
    AssessmentConfiguration.init(),
    AuditLog.init(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    School.deleteMany({}),
    User.deleteMany({}),
    AcademicYear.deleteMany({}),
    Term.deleteMany({}),
    ClassLevel.deleteMany({}),
    Stream.deleteMany({}),
    Subject.deleteMany({}),
    GradingScale.deleteMany({}),
    AssessmentConfiguration.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('school and academic setup', () => {
  it('enforces school read/update permissions and audits updates', async () => {
    const { agent, token } = await auth();
    expect((await agent.get('/api/v1/school').set(bearer(token))).status).toBe(200);
    const updated = await agent
      .patch('/api/v1/school')
      .set(bearer(token))
      .send({ name: 'Updated School', currency: 'USD' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.school.currency).toBe('USD');
    expect(await AuditLog.countDocuments({ action: 'SCHOOL_UPDATED' })).toBe(1);

    const teacherAuth = await auth(ROLES.TEACHER, 'TEACH', 'teacher@example.com');
    const denied = await teacherAuth.agent
      .patch('/api/v1/school')
      .set(bearer(teacherAuth.token))
      .send({ name: 'No' });
    expect(denied.status).toBe(403);
  });

  it('validates academic-year dates and one active academic year', async () => {
    const { agent, token } = await auth();
    const invalid = await agent
      .post('/api/v1/academic-years')
      .set(bearer(token))
      .send({ name: '2026', startDate: '2026-12-01', endDate: '2026-01-01' });
    expect(invalid.status).toBe(400);

    const first = await agent
      .post('/api/v1/academic-years')
      .set(bearer(token))
      .send({ name: '2026', startDate: '2026-01-01', endDate: '2026-12-31' });
    const second = await agent
      .post('/api/v1/academic-years')
      .set(bearer(token))
      .send({ name: '2027', startDate: '2027-01-01', endDate: '2027-12-31' });
    await agent
      .post(`/api/v1/academic-years/${first.body.data.academicYear.id}/activate`)
      .set(bearer(token));
    await agent
      .post(`/api/v1/academic-years/${second.body.data.academicYear.id}/activate`)
      .set(bearer(token));
    expect(await AcademicYear.countDocuments({ status: 'active' })).toBe(1);
  });

  it('validates term containment, overlap prevention and one active term', async () => {
    const { agent, token } = await auth();
    const year = await agent
      .post('/api/v1/academic-years')
      .set(bearer(token))
      .send({ name: '2026', startDate: '2026-01-01', endDate: '2026-12-31' });
    const academicYearId = year.body.data.academicYear.id;
    const outside = await agent.post('/api/v1/terms').set(bearer(token)).send({
      academicYearId,
      name: 'Term 0',
      order: 1,
      startDate: '2025-12-01',
      endDate: '2026-02-01',
    });
    expect(outside.status).toBe(400);

    const term1 = await agent.post('/api/v1/terms').set(bearer(token)).send({
      academicYearId,
      name: 'Term 1',
      order: 1,
      startDate: '2026-01-10',
      endDate: '2026-03-20',
    });
    const overlap = await agent.post('/api/v1/terms').set(bearer(token)).send({
      academicYearId,
      name: 'Term 2',
      order: 2,
      startDate: '2026-03-01',
      endDate: '2026-05-20',
    });
    expect(overlap.status).toBe(400);
    const term3 = await agent.post('/api/v1/terms').set(bearer(token)).send({
      academicYearId,
      name: 'Term 3',
      order: 3,
      startDate: '2026-07-01',
      endDate: '2026-09-20',
    });
    await agent.post(`/api/v1/terms/${term1.body.data.term.id}/activate`).set(bearer(token));
    await agent.post(`/api/v1/terms/${term3.body.data.term.id}/activate`).set(bearer(token));
    expect(await Term.countDocuments({ status: 'active' })).toBe(1);
  });

  it('initializes JSS 1 to SSS 3 and enforces class code uniqueness', async () => {
    const { agent, token } = await auth();
    const list = await agent.get('/api/v1/class-levels').set(bearer(token));
    expect(list.body.data.classLevels.map((item) => item.name)).toEqual([
      'JSS 1',
      'JSS 2',
      'JSS 3',
      'SSS 1',
      'SSS 2',
      'SSS 3',
    ]);
    const duplicate = await agent
      .post('/api/v1/class-levels')
      .set(bearer(token))
      .send({ name: 'JSS 1', code: 'JSS1', order: 1 });
    expect(duplicate.status).toBe(409);
  });

  it('enforces stream uniqueness within class and archives instead of deleting', async () => {
    const { agent, token } = await auth();
    const classList = await agent.get('/api/v1/class-levels').set(bearer(token));
    const classLevelId = classList.body.data.classLevels[0].id;
    const stream = await agent
      .post('/api/v1/streams')
      .set(bearer(token))
      .send({ classLevelId, name: 'A', code: 'A' });
    const duplicate = await agent
      .post('/api/v1/streams')
      .set(bearer(token))
      .send({ classLevelId, name: 'A', code: 'A' });
    expect(duplicate.status).toBe(409);
    const archived = await agent
      .post(`/api/v1/streams/${stream.body.data.stream.id}/archive`)
      .set(bearer(token));
    expect(archived.body.data.stream.status).toBe('archived');
  });

  it('enforces subject code uniqueness', async () => {
    const { agent, token } = await auth();
    const classList = await agent.get('/api/v1/class-levels').set(bearer(token));
    const applicableClassLevelIds = [classList.body.data.classLevels[0].id];
    await agent
      .post('/api/v1/subjects')
      .set(bearer(token))
      .send({ code: 'ENG', name: 'English', applicableClassLevelIds });
    const duplicate = await agent
      .post('/api/v1/subjects')
      .set(bearer(token))
      .send({ code: 'ENG', name: 'English 2', applicableClassLevelIds });
    expect(duplicate.status).toBe(409);
  });

  it('rejects grading overlap and maintains one default grading scale', async () => {
    const { agent, token } = await auth();
    const overlap = await agent
      .post('/api/v1/grading-scales')
      .set(bearer(token))
      .send({
        name: 'Bad scale',
        passMark: 50,
        bands: [
          { min: 0, max: 60, grade: 'F', remark: 'Fail' },
          { min: 50, max: 100, grade: 'P', remark: 'Pass' },
        ],
      });
    expect(overlap.status).toBe(400);
    const first = await agent
      .post('/api/v1/grading-scales')
      .set(bearer(token))
      .send({
        name: 'Scale 1',
        passMark: 50,
        isDefault: true,
        bands: [
          { min: 0, max: 49, grade: 'F', remark: 'Fail' },
          { min: 50, max: 100, grade: 'P', remark: 'Pass' },
        ],
      });
    const second = await agent
      .post('/api/v1/grading-scales')
      .set(bearer(token))
      .send({
        name: 'Scale 2',
        passMark: 40,
        isDefault: true,
        bands: [
          { min: 0, max: 39, grade: 'F', remark: 'Fail' },
          { min: 40, max: 100, grade: 'P', remark: 'Pass' },
        ],
      });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(await GradingScale.countDocuments({ isDefault: true })).toBe(1);
  });

  it('validates assessment weights and receipt patterns', async () => {
    const { agent, token } = await auth();
    const badWeights = await agent
      .post('/api/v1/assessment-configurations')
      .set(bearer(token))
      .send({
        name: 'Bad weights',
        components: [{ name: 'Exam', code: 'EX', weight: 90, maxScore: 100, order: 1 }],
      });
    expect(badWeights.status).toBe(400);

    const badPattern = await agent
      .patch('/api/v1/school')
      .set(bearer(token))
      .send({ receiptSettings: { receiptPattern: '{SCHOOL_CODE}-{YEAR}' } });
    expect(badPattern.status).toBe(400);
  });

  it('enforces school-context isolation and unauthorized capability returns 403', async () => {
    const authA = await auth(ROLES.SCHOOL_ADMIN, 'AONE', 'a@example.com');
    const schoolB = await createSchool('BTWO');
    const other = await ClassLevel.create({
      schoolId: schoolB._id,
      name: 'Senior 1',
      code: 'S1',
      order: 1,
    });
    const isolated = await authA.agent
      .patch(`/api/v1/class-levels/${other._id}`)
      .set(bearer(authA.token))
      .send({ name: 'JSS 2' });
    expect(isolated.status).toBe(404);

    const teacherAuth = await auth(ROLES.TEACHER, 'TCHR', 't@example.com');
    const denied = await teacherAuth.agent
      .post('/api/v1/subjects')
      .set(bearer(teacherAuth.token))
      .send({ code: 'SCI', name: 'Science', applicableClassLevelIds: [] });
    expect(denied.status).toBe(403);
  });
});
