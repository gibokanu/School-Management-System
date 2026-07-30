import { ROLES, getCapabilitiesForRole } from '@ssms/shared';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { School } from '../src/models/School.js';
import { User } from '../src/models/User.js';
import { AcademicYear } from '../src/modules/academics/models/AcademicYear.js';
import { ClassLevel } from '../src/modules/academics/models/ClassLevel.js';
import { Stream } from '../src/modules/academics/models/Stream.js';
import { Term } from '../src/modules/academics/models/Term.js';
import { AttendanceRecord } from '../src/modules/attendance/models/AttendanceRecord.js';
import { Guardian } from '../src/modules/people/models/Guardian.js';
import { Student } from '../src/modules/people/models/Student.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;
const app = createApp();

async function createSchool(code = 'JDSS') {
  return School.create({ name: `${code} Secondary School`, code, normalizedCode: code });
}

async function createUser({ school, role = ROLES.SCHOOL_ADMIN, email = 'admin@example.com' }) {
  return User.create({
    schoolId: school._id,
    fullName: 'Attendance User',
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

async function setupRegister(agent, token) {
  const classList = await agent.get('/api/v1/class-levels').set(bearer(token));
  const classLevelId = classList.body.data.classLevels[0].id;
  const stream = await agent
    .post('/api/v1/streams')
    .set(bearer(token))
    .send({ classLevelId, name: 'A', code: 'A' });
  const year = await agent.post('/api/v1/academic-years').set(bearer(token)).send({
    name: '2026',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  });
  const term = await agent.post('/api/v1/terms').set(bearer(token)).send({
    academicYearId: year.body.data.academicYear.id,
    name: 'Term 1',
    order: 1,
    startDate: '2026-01-10',
    endDate: '2026-03-20',
  });
  const students = [];
  for (const [index, firstName] of ['Ayen', 'Bol', 'Chol'].entries()) {
    const admitted = await agent
      .post('/api/v1/students/admissions')
      .set(bearer(token))
      .send({
        admissionNumber: `ADM-00${index + 1}`,
        firstName,
        lastName: 'Deng',
        gender: index === 1 ? 'male' : 'female',
        dateOfBirth: '2011-05-12',
        classLevelId,
        streamId: stream.body.data.stream.id,
        guardians: [
          {
            firstName: `Guardian${index}`,
            lastName: 'Deng',
            relationship: 'guardian',
            phone: `+21191234567${index}`,
          },
        ],
      });
    students.push(admitted.body.data.student);
  }
  return {
    classLevelId,
    streamId: stream.body.data.stream.id,
    academicYearId: year.body.data.academicYear.id,
    termId: term.body.data.term.id,
    students,
  };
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
    Guardian.init(),
    Student.init(),
    AttendanceRecord.init(),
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
    Guardian.deleteMany({}),
    Student.deleteMany({}),
    AttendanceRecord.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('attendance management', () => {
  it('bulk marks a daily class and stream register with all attendance statuses', async () => {
    const { agent, token } = await auth();
    const register = await setupRegister(agent, token);
    const response = await agent
      .post('/api/v1/attendance/bulk')
      .set(bearer(token))
      .send({
        attendanceDate: '2026-02-01',
        classLevelId: register.classLevelId,
        streamId: register.streamId,
        academicYearId: register.academicYearId,
        termId: register.termId,
        records: [
          { studentId: register.students[0].id, status: 'present' },
          { studentId: register.students[1].id, status: 'late' },
          { studentId: register.students[2].id, status: 'sick' },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.data.attendanceRecords.map((record) => record.status)).toEqual([
      'present',
      'late',
      'sick',
    ]);
    expect(await AuditLog.countDocuments({ action: 'ATTENDANCE_BULK_MARKED' })).toBe(1);
  });

  it('rejects students outside the selected class and stream', async () => {
    const { agent, token } = await auth();
    const register = await setupRegister(agent, token);
    const otherClass = (await agent.get('/api/v1/class-levels').set(bearer(token))).body.data
      .classLevels[1].id;
    const bad = await agent
      .post('/api/v1/attendance/bulk')
      .set(bearer(token))
      .send({
        attendanceDate: '2026-02-01',
        classLevelId: otherClass,
        streamId: register.streamId,
        records: [{ studentId: register.students[0].id, status: 'present' }],
      });
    expect(bad.status).toBe(400);
  });

  it('supports correction workflow and daily and term percentage summaries', async () => {
    const { agent, token } = await auth();
    const register = await setupRegister(agent, token);
    const bulk = await agent
      .post('/api/v1/attendance/bulk')
      .set(bearer(token))
      .send({
        attendanceDate: '2026-02-01',
        classLevelId: register.classLevelId,
        streamId: register.streamId,
        academicYearId: register.academicYearId,
        termId: register.termId,
        records: [
          { studentId: register.students[0].id, status: 'present' },
          { studentId: register.students[1].id, status: 'absent' },
          { studentId: register.students[2].id, status: 'excused' },
        ],
      });
    const correction = await agent
      .post(`/api/v1/attendance/${bulk.body.data.attendanceRecords[1].id}/correct`)
      .set(bearer(token))
      .send({ status: 'late', reason: 'Student arrived after register was submitted.' });
    expect(correction.status).toBe(200);
    expect(correction.body.data.attendanceRecord.corrections).toHaveLength(1);

    const daily = await agent.get('/api/v1/attendance/summary?date=2026-02-01').set(bearer(token));
    expect(daily.body.data.summary.attendancePercentage).toBe(66.67);

    const term = await agent
      .get(`/api/v1/attendance/summary?termId=${register.termId}`)
      .set(bearer(token));
    expect(term.body.data.summary.total).toBe(3);
    expect(await AuditLog.countDocuments({ action: 'ATTENDANCE_CORRECTED' })).toBe(1);
  });

  it('enforces role permissions and school isolation', async () => {
    const admin = await auth(ROLES.SCHOOL_ADMIN, 'FIRST', 'first@example.com');
    const register = await setupRegister(admin.agent, admin.token);
    const bulk = await admin.agent
      .post('/api/v1/attendance/bulk')
      .set(bearer(admin.token))
      .send({
        attendanceDate: '2026-02-01',
        classLevelId: register.classLevelId,
        streamId: register.streamId,
        records: [{ studentId: register.students[0].id, status: 'present' }],
      });

    const teacher = await auth(ROLES.TEACHER, 'TEACH', 'teacher@example.com');
    const denied = await teacher.agent
      .post(`/api/v1/attendance/${bulk.body.data.attendanceRecords[0].id}/correct`)
      .set(bearer(teacher.token))
      .send({ status: 'absent', reason: 'No authority.' });
    expect(denied.status).toBe(403);

    const other = await auth(ROLES.SCHOOL_ADMIN, 'SECOND', 'second@example.com');
    const hidden = await other.agent
      .get('/api/v1/attendance?date=2026-02-01')
      .set(bearer(other.token));
    expect(hidden.body.data.attendanceRecords).toHaveLength(0);
  });
});
