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
import { FeeLedgerEntry } from '../src/modules/fees/models/FeeLedgerEntry.js';
import { FeeStructure } from '../src/modules/fees/models/FeeStructure.js';
import { Payment } from '../src/modules/fees/models/Payment.js';
import { Receipt } from '../src/modules/fees/models/Receipt.js';
import { StudentFeeAccount } from '../src/modules/fees/models/StudentFeeAccount.js';
import { Guardian } from '../src/modules/people/models/Guardian.js';
import { Student } from '../src/modules/people/models/Student.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;
const app = createApp();

async function createSchool(code = 'JDSS') {
  return School.create({
    name: `${code} Secondary School`,
    code,
    normalizedCode: code,
    receiptSettings: {
      receiptPrefix: 'SHT',
      receiptPattern: 'SHT-{YEAR}-{TERM}-{SEQUENCE}',
      sequencePadding: 6,
      nextSequence: 1,
    },
  });
}

async function createUser({ school, role = ROLES.SCHOOL_ADMIN, email = 'finance@example.com' }) {
  return User.create({
    schoolId: school._id,
    fullName: 'Finance User',
    email,
    role,
    capabilities: getCapabilitiesForRole(role),
    passwordHash: await hashPassword('ValidPass123'),
  });
}

async function auth(role = ROLES.SCHOOL_ADMIN, schoolCode = 'JDSS', email = 'finance@example.com') {
  const school = await createSchool(schoolCode);
  await createUser({ school, role, email });
  const agent = request.agent(app);
  const login = await agent.post('/api/v1/auth/login').send({ email, password: 'ValidPass123' });
  return { agent, token: login.body.data.accessToken, school };
}

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

async function setupStudent(agent, token) {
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
  const student = await agent
    .post('/api/v1/students/admissions')
    .set(bearer(token))
    .send({
      admissionNumber: 'ADM-001',
      firstName: 'Ayen',
      lastName: 'Deng',
      gender: 'female',
      dateOfBirth: '2011-05-12',
      classLevelId,
      streamId: stream.body.data.stream.id,
      guardians: [
        {
          firstName: 'Deng',
          lastName: 'Akol',
          relationship: 'father',
          phone: '+211912345678',
        },
      ],
    });
  return {
    classLevelId,
    academicYearId: year.body.data.academicYear.id,
    termId: term.body.data.term.id,
    student: student.body.data.student,
  };
}

async function createStructure(agent, token, setup) {
  return agent
    .post('/api/v1/finance/fee-structures')
    .set(bearer(token))
    .send({
      academicYearId: setup.academicYearId,
      termId: setup.termId,
      classLevelId: setup.classLevelId,
      name: 'Senior 1 Term 1 Fees',
      currency: 'SSP',
      effectiveFrom: '2026-01-01',
      status: 'active',
      items: [
        { name: 'Tuition', category: 'tuition', amount: 1000, optional: false },
        { name: 'Library', category: 'library', amount: 200, optional: false },
        { name: 'Transport', category: 'transport', amount: 300, optional: true },
      ],
    });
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
    StudentFeeAccount.init(),
    FeeStructure.init(),
    FeeLedgerEntry.init(),
    Payment.init(),
    Receipt.init(),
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
    StudentFeeAccount.deleteMany({}),
    FeeStructure.deleteMany({}),
    FeeLedgerEntry.deleteMany({}),
    Payment.deleteMany({}),
    Receipt.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('student fees and payments', () => {
  it('automatically creates a fee account when a student is admitted', async () => {
    const { agent, token } = await auth();
    const setup = await setupStudent(agent, token);
    expect(await StudentFeeAccount.countDocuments({ studentId: setup.student.id })).toBe(1);
    expect(await AuditLog.countDocuments({ action: 'FEE_ACCOUNT_CREATED' })).toBe(1);
  });

  it('creates fee structures and assigns required charges only', async () => {
    const { agent, token } = await auth();
    const setup = await setupStudent(agent, token);
    const structure = await createStructure(agent, token, setup);
    expect(structure.status).toBe(201);
    const assigned = await agent
      .post('/api/v1/finance/fee-assignments')
      .set(bearer(token))
      .send({
        feeStructureId: structure.body.data.feeStructure.id,
        studentIds: [setup.student.id],
      });
    expect(assigned.status).toBe(201);
    expect(assigned.body.data.ledgerEntries).toHaveLength(2);
    const accounts = await agent.get('/api/v1/finance/accounts').set(bearer(token));
    expect(accounts.body.data.accounts[0].outstandingBalance).toBe(1200);
    expect(await AuditLog.countDocuments({ action: 'CHARGE_CREATED' })).toBe(2);
  });

  it('posts partial and full payments with immutable unique receipts', async () => {
    const { agent, token } = await auth();
    const setup = await setupStudent(agent, token);
    const structure = await createStructure(agent, token, setup);
    await agent
      .post('/api/v1/finance/fee-assignments')
      .set(bearer(token))
      .send({
        feeStructureId: structure.body.data.feeStructure.id,
        studentIds: [setup.student.id],
      });
    const partial = await agent.post('/api/v1/finance/payments').set(bearer(token)).send({
      studentId: setup.student.id,
      termId: setup.termId,
      amount: 500,
      method: 'cash',
    });
    expect(partial.status).toBe(201);
    expect(partial.body.data.receipt.receiptNumber).toBe('SHT-2026-T1-000001');

    const full = await agent.post('/api/v1/finance/payments').set(bearer(token)).send({
      studentId: setup.student.id,
      termId: setup.termId,
      amount: 700,
      method: 'mobile_money',
      reference: 'MOMO-1',
    });
    expect(full.body.data.receipt.receiptNumber).toBe('SHT-2026-T1-000002');
    const accounts = await agent.get('/api/v1/finance/accounts').set(bearer(token));
    expect(accounts.body.data.accounts[0].outstandingBalance).toBe(0);
    expect(await Payment.countDocuments({})).toBe(2);
    expect(await Receipt.countDocuments({})).toBe(2);
    expect(await AuditLog.countDocuments({ action: 'RECEIPT_ISSUED' })).toBe(2);
  });

  it('replays payment creation safely when Idempotency-Key is reused', async () => {
    const { agent, token } = await auth();
    const setup = await setupStudent(agent, token);
    const structure = await createStructure(agent, token, setup);
    await agent
      .post('/api/v1/finance/fee-assignments')
      .set(bearer(token))
      .send({
        feeStructureId: structure.body.data.feeStructure.id,
        studentIds: [setup.student.id],
      });

    const requestBody = {
      studentId: setup.student.id,
      termId: setup.termId,
      amount: 500,
      method: 'cash',
    };
    const first = await agent
      .post('/api/v1/finance/payments')
      .set(bearer(token))
      .set('Idempotency-Key', 'payment-retry-001')
      .send(requestBody);
    const replay = await agent
      .post('/api/v1/finance/payments')
      .set(bearer(token))
      .set('Idempotency-Key', 'payment-retry-001')
      .send(requestBody);

    expect(first.status).toBe(201);
    expect(replay.status).toBe(200);
    expect(replay.body.data.idempotentReplay).toBe(true);
    expect(replay.body.data.receipt.receiptNumber).toBe(first.body.data.receipt.receiptNumber);
    expect(await Payment.countDocuments({})).toBe(1);
    expect(await Receipt.countDocuments({})).toBe(1);
  });

  it('prevents overpayments and applies approved discounts, waivers and adjustments', async () => {
    const { agent, token } = await auth();
    const setup = await setupStudent(agent, token);
    await agent.post('/api/v1/finance/charges').set(bearer(token)).send({
      studentId: setup.student.id,
      amount: 1000,
      description: 'Custom school charge',
    });
    const discount = await agent.post('/api/v1/finance/discounts').set(bearer(token)).send({
      studentId: setup.student.id,
      discountType: 'percentage',
      value: 10,
      reason: 'staff_child',
      approvalReference: 'APP-1',
    });
    expect(discount.status).toBe(201);
    const waiver = await agent.post('/api/v1/finance/waivers').set(bearer(token)).send({
      studentId: setup.student.id,
      waiverType: 'partial',
      amount: 100,
      reason: 'Special approval',
      approvalReference: 'APP-2',
    });
    expect(waiver.status).toBe(201);
    const adjustment = await agent.post('/api/v1/finance/adjustments').set(bearer(token)).send({
      studentId: setup.student.id,
      direction: 'debit',
      amount: 50,
      reason: 'Manual correction',
    });
    expect(adjustment.status).toBe(201);
    const overpay = await agent.post('/api/v1/finance/payments').set(bearer(token)).send({
      studentId: setup.student.id,
      amount: 1000,
      method: 'bank',
    });
    expect(overpay.status).toBe(400);
    expect(overpay.body.error.code).toBe('OVERPAYMENT_NOT_ALLOWED');
  });

  it('returns finance dashboard and data reports', async () => {
    const { agent, token } = await auth();
    const setup = await setupStudent(agent, token);
    await agent.post('/api/v1/finance/charges').set(bearer(token)).send({
      studentId: setup.student.id,
      termId: setup.termId,
      amount: 1000,
      description: 'Tuition',
    });
    await agent.post('/api/v1/finance/payments').set(bearer(token)).send({
      studentId: setup.student.id,
      termId: setup.termId,
      amount: 300,
      method: 'cash',
    });
    const dashboard = await agent.get('/api/v1/finance/dashboard').set(bearer(token));
    expect(dashboard.body.data.dashboard.totalCollections).toBe(300);
    expect(dashboard.body.data.dashboard.outstandingBalances).toBe(700);
    const statement = await agent
      .get(`/api/v1/finance/students/${setup.student.id}/statement`)
      .set(bearer(token));
    expect(statement.body.data.statement.ledger).toHaveLength(2);
    const reports = await agent
      .get(`/api/v1/finance/reports?termId=${setup.termId}`)
      .set(bearer(token));
    expect(reports.body.data.reports.termCollection).toBe(300);
  });

  it('enforces finance permissions', async () => {
    const teacher = await auth(ROLES.TEACHER, 'TEACH', 'teacher@example.com');
    const denied = await teacher.agent.get('/api/v1/finance/accounts').set(bearer(teacher.token));
    expect(denied.status).toBe(403);

    const cashier = await auth(ROLES.CASHIER, 'CASH', 'cashier@example.com');
    const cannotCreateFees = await cashier.agent
      .post('/api/v1/finance/fee-structures')
      .set(bearer(cashier.token))
      .send({});
    expect(cannotCreateFees.status).toBe(403);
  });
});
