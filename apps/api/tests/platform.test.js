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
import { FeeLedgerEntry } from '../src/modules/fees/models/FeeLedgerEntry.js';
import { Payment } from '../src/modules/fees/models/Payment.js';
import { StudentFeeAccount } from '../src/modules/fees/models/StudentFeeAccount.js';
import { Student } from '../src/modules/people/models/Student.js';
import { BackupRecord } from '../src/modules/platform/models/BackupRecord.js';
import { OperationalEvent } from '../src/modules/platform/models/OperationalEvent.js';
import { StudentResult } from '../src/modules/reports/models/StudentResult.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;
const app = createApp();

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

async function setup() {
  const school = await School.create({
    name: 'Juba Operations Secondary School',
    code: 'JOSS',
    normalizedCode: 'JOSS',
  });
  const admin = await User.create({
    schoolId: school._id,
    fullName: 'School Admin',
    email: 'ops@example.com',
    role: ROLES.SCHOOL_ADMIN,
    capabilities: getCapabilitiesForRole(ROLES.SCHOOL_ADMIN),
    passwordHash: await hashPassword('ValidPass123'),
  });
  const agent = request.agent(app);
  const login = await agent
    .post('/api/v1/auth/login')
    .send({ email: 'ops@example.com', password: 'ValidPass123' });
  const year = await AcademicYear.create({
    schoolId: school._id,
    name: '2026',
    startDate: new Date('2026-01-01'),
    endDate: new Date('2026-12-31'),
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  const term = await Term.create({
    schoolId: school._id,
    academicYearId: year._id,
    name: 'Term 1',
    order: 1,
    startDate: new Date('2026-01-10'),
    endDate: new Date('2026-03-20'),
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  const classLevel = await ClassLevel.create({
    schoolId: school._id,
    name: 'Senior 1',
    code: 'S1',
    order: 1,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  const stream = await Stream.create({
    schoolId: school._id,
    classLevelId: classLevel._id,
    name: 'A',
    code: 'A',
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  const student = await Student.create({
    schoolId: school._id,
    admissionNumber: 'ADM-100',
    firstName: 'Ayen',
    lastName: 'Deng',
    gender: 'female',
    dateOfBirth: new Date('2011-05-12'),
    classLevelId: classLevel._id,
    streamId: stream._id,
    academicYearId: year._id,
    termId: term._id,
    guardianIds: [admin._id],
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  const account = await StudentFeeAccount.create({
    schoolId: school._id,
    studentId: student._id,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  await Promise.all([
    AttendanceRecord.create({
      schoolId: school._id,
      studentId: student._id,
      classLevelId: classLevel._id,
      streamId: stream._id,
      academicYearId: year._id,
      termId: term._id,
      attendanceDate: new Date('2026-02-01'),
      status: 'present',
      markedBy: admin._id,
    }),
    FeeLedgerEntry.create({
      schoolId: school._id,
      studentId: student._id,
      accountId: account._id,
      academicYearId: year._id,
      termId: term._id,
      type: 'charge',
      description: 'Tuition',
      debit: 1000,
      createdBy: admin._id,
    }),
    Payment.create({
      schoolId: school._id,
      studentId: student._id,
      accountId: account._id,
      academicYearId: year._id,
      termId: term._id,
      amount: 400,
      method: 'cash',
      receivedBy: admin._id,
    }),
    StudentResult.create({
      schoolId: school._id,
      studentId: student._id,
      academicYearId: year._id,
      termId: term._id,
      classLevelId: classLevel._id,
      streamId: stream._id,
      subjects: [],
      total: 80,
      average: 80,
      passStatus: 'pass',
      promotionEligibility: 'promote',
      status: 'released',
      generatedBy: admin._id,
    }),
  ]);
  return {
    agent,
    token: login.body.data.accessToken,
    yearId: year._id.toString(),
    termId: term._id.toString(),
    classLevelId: classLevel._id.toString(),
    streamId: stream._id.toString(),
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
    Student.init(),
    StudentFeeAccount.init(),
    FeeLedgerEntry.init(),
    Payment.init(),
    AttendanceRecord.init(),
    StudentResult.init(),
    BackupRecord.init(),
    OperationalEvent.init(),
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
    Student.deleteMany({}),
    StudentFeeAccount.deleteMany({}),
    FeeLedgerEntry.deleteMany({}),
    Payment.deleteMany({}),
    AttendanceRecord.deleteMany({}),
    StudentResult.deleteMany({}),
    BackupRecord.deleteMany({}),
    OperationalEvent.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('platform reporting and administration', () => {
  it('returns role-aware dashboard KPIs', async () => {
    const ctx = await setup();
    const response = await ctx.agent.get('/api/v1/platform/dashboard').set(bearer(ctx.token));
    expect(response.status).toBe(200);
    expect(response.body.data.dashboard.kpis.enrollment).toBe(1);
    expect(response.body.data.dashboard.kpis.attendancePercentage).toBe(100);
    expect(response.body.data.dashboard.kpis.collections).toBe(400);
    expect(response.body.data.dashboard.kpis.outstandingBalances).toBe(1000);
    expect(response.body.data.dashboard.kpis.passRate).toBe(100);
  });

  it('returns filtered reports and exports CSV and Excel-compatible data', async () => {
    const ctx = await setup();
    const report = await ctx.agent
      .get(`/api/v1/platform/reports/student-enrollment?classLevelId=${ctx.classLevelId}`)
      .set(bearer(ctx.token));
    expect(report.status).toBe(200);
    expect(report.body.data.report.rows[0].admissionNumber).toBe('ADM-100');

    const csv = await ctx.agent
      .get('/api/v1/platform/reports/student-enrollment/export?format=csv')
      .set(bearer(ctx.token));
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('admissionNumber');

    const excel = await ctx.agent
      .get('/api/v1/platform/reports/finance/export?format=excel')
      .set(bearer(ctx.token));
    expect(excel.status).toBe(200);
    expect(excel.text).toContain('<Workbook');
    expect(await AuditLog.countDocuments({ action: 'REPORT_EXPORTED' })).toBe(2);
  });

  it('updates platform configuration and records backup/admin operations', async () => {
    const ctx = await setup();
    const updated = await ctx.agent
      .patch('/api/v1/platform/config')
      .set(bearer(ctx.token))
      .send({
        featureFlags: { reportingExports: true, ranking: false },
        maintenanceMode: { enabled: false, message: 'Weekend maintenance' },
        platformSettings: { backupRetentionDays: 45 },
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.config.platformSettings.backupRetentionDays).toBe(45);

    const backup = await ctx.agent.post('/api/v1/platform/backups').set(bearer(ctx.token)).send({});
    expect(backup.status).toBe(201);
    expect(backup.body.data.backup.status).toBe('queued');

    const validation = await ctx.agent.get('/api/v1/platform/validation').set(bearer(ctx.token));
    expect(validation.status).toBe(200);
    expect(validation.body.data.validation.checks.length).toBeGreaterThan(0);

    const history = await ctx.agent.get('/api/v1/platform/backups').set(bearer(ctx.token));
    expect(history.body.data.backups).toHaveLength(1);
  });

  it('previews academic year rollover without changing enrollment', async () => {
    const ctx = await setup();
    const rollover = await ctx.agent
      .post('/api/v1/platform/rollover/preview')
      .set(bearer(ctx.token))
      .send({
        fromAcademicYearId: ctx.yearId,
      });
    expect(rollover.status).toBe(200);
    expect(rollover.body.data.rollover.readiness.activeStudents).toBe(1);
    expect(await AuditLog.countDocuments({ action: 'ROLLOVER_PREVIEWED' })).toBe(1);
  });
});
