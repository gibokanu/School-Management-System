import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { newId } from '../src/db/object-id.js';
import { disconnectDatabase } from '../src/db/prisma.js';
import { School, reserveReceiptSequence } from '../src/models/School.js';
import { User } from '../src/models/User.js';
import { AcademicYear } from '../src/modules/academics/models/AcademicYear.js';
import { GradingScale } from '../src/modules/academics/models/GradingScale.js';
import { Term } from '../src/modules/academics/models/Term.js';
import { AttendanceRecord } from '../src/modules/attendance/models/AttendanceRecord.js';
import { FeeLedgerEntry } from '../src/modules/fees/models/FeeLedgerEntry.js';
import { FeeStructure } from '../src/modules/fees/models/FeeStructure.js';
import { Payment } from '../src/modules/fees/models/Payment.js';
import { updateCurrentSchool } from '../src/modules/setup/services/school.service.js';

const schoolId = newId();
const actor = newId();
const duplicate = { code: 'P2002' };

beforeEach(async () => {
  await Promise.all(
    [
      School,
      User,
      AcademicYear,
      Term,
      GradingScale,
      AttendanceRecord,
      FeeLedgerEntry,
      FeeStructure,
      Payment,
    ].map((model) => model.deleteMany({})),
  );
});

afterAll(disconnectDatabase);

function year(values = {}) {
  return AcademicYear.create({
    schoolId,
    name: '2026',
    startDate: new Date('2026-01-01'),
    endDate: new Date('2026-12-31'),
    ...values,
  });
}

function ledgerEntry(values) {
  return FeeLedgerEntry.create({
    schoolId,
    studentId: actor,
    accountId: actor,
    type: 'charge',
    description: 'Fee',
    createdBy: actor,
    ...values,
  });
}

function payment(values = {}) {
  return Payment.create({
    schoolId,
    studentId: actor,
    accountId: actor,
    amount: 10,
    method: 'cash',
    receivedBy: actor,
    ...values,
  });
}

describe('database rules', () => {
  it('generates unique 24-character hex ids', () => {
    const ids = Array.from({ length: 1000 }, newId);
    expect(new Set(ids).size).toBe(1000);
    expect(ids.every((id) => /^[a-f\d]{24}$/.test(id))).toBe(true);
  });

  it('allows one active year per school and one active term per year', async () => {
    const active = await year({ status: 'active' });
    await expect(year({ name: '2027', status: 'active' })).rejects.toMatchObject(duplicate);
    await year({ name: '2027', status: 'active', schoolId: newId() });

    const term = (order) =>
      Term.create({
        schoolId,
        academicYearId: active._id,
        name: `Term ${order}`,
        order,
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-04-01'),
        status: 'active',
      });
    await term(1);
    await expect(term(2)).rejects.toMatchObject(duplicate);
  });

  it('allows one default grading scale per school', async () => {
    const scale = (name, isDefault) =>
      GradingScale.create({ schoolId, name, passMark: 50, bands: [], isDefault });
    await scale('A', true);
    await scale('B', false);
    await expect(scale('C', true)).rejects.toMatchObject(duplicate);
  });

  it('treats a missing term as equal in unique rules, but not a missing idempotency key', async () => {
    const structure = () =>
      FeeStructure.create({
        schoolId,
        academicYearId: actor,
        classLevelId: actor,
        name: 'Annual',
        effectiveFrom: new Date(),
        createdBy: actor,
        updatedBy: actor,
      });
    await structure();
    await expect(structure()).rejects.toMatchObject(duplicate);

    await payment();
    await payment();
    await payment({ idempotencyKey: 'once' });
    await expect(payment({ idempotencyKey: 'once' })).rejects.toMatchObject(duplicate);
  });

  it('adds money exactly', async () => {
    await ledgerEntry({ debit: 0.1 });
    await ledgerEntry({ debit: 0.2 });
    expect(await FeeLedgerEntry.sum({ schoolId }, ['debit', 'credit'])).toEqual({
      debit: 0.3,
      credit: 0,
    });
  });

  it('reserves receipt numbers without duplicates under concurrency', async () => {
    const school = await School.create({ name: 'School', code: 'SCH' });
    const reserved = await Promise.all(
      Array.from({ length: 20 }, () => reserveReceiptSequence(school._id)),
    );
    const sequences = reserved.map((item) => item.receiptSettings.nextSequence);
    expect(sequences.sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect((await School.findById(school._id)).receiptSettings.nextSequence).toBe(21);
  });

  it('keeps the receipt sequence when other receipt settings change', async () => {
    const school = await School.create({
      name: 'School',
      code: 'SCH',
      receiptSettings: { nextSequence: 42 },
    });
    const result = await updateCurrentSchool({
      req: { user: { schoolId: school._id, sub: actor } },
      data: { receiptSettings: { sequencePadding: 4 } },
    });
    expect(result.school.receiptSettings).toMatchObject({ nextSequence: 42, sequencePadding: 4 });
  });
});

describe('model layer', () => {
  it('never treats an undefined filter value as "match everything"', async () => {
    await year();
    expect(await AcademicYear.countDocuments({ schoolId: undefined })).toBe(0);
    expect(await AcademicYear.countDocuments({ _id: { $ne: undefined } })).toBe(1);
    expect(await AcademicYear.countDocuments({ notAColumn: 'x' })).toBe(0);
    await expect((async () => AcademicYear.find({ name: { $regex: 'x' } }))()).rejects.toThrow(
      'Unsupported filter operator',
    );
  });

  it('keeps rows with missing values in negative filters', async () => {
    await payment();
    await payment({ idempotencyKey: 'a' });
    expect(await Payment.countDocuments({ idempotencyKey: { $ne: 'a' } })).toBe(1);
    expect(await Payment.countDocuments({ idempotencyKey: { $nin: ['b'] } })).toBe(2);
    expect(await Payment.countDocuments({ idempotencyKey: { $exists: false } })).toBe(1);
  });

  it('matches search text literally', async () => {
    await year({ name: 'Year 50%' });
    await year({ name: 'Year 501' });
    expect(await AcademicYear.countDocuments({ name: { $contains: '50%' } })).toBe(1);
    expect(await AcademicYear.countDocuments({ name: { $contains: 'YEAR' } })).toBe(2);
  });

  it('creates one record when the same upsert races', async () => {
    const attendanceDate = new Date('2026-10-05');
    const key = { schoolId, studentId: actor, attendanceDate };
    const values = { ...key, classLevelId: actor, streamId: actor, status: 'late', markedBy: actor };
    await Promise.all(
      Array.from({ length: 5 }, () =>
        AttendanceRecord.findOneAndUpdate(key, { $set: values }, { upsert: true }),
      ),
    );
    expect(await AttendanceRecord.countDocuments({ schoolId })).toBe(1);
  });

  it('hides password hashes and survives saving with a missing school', async () => {
    const created = await User.create({
      schoolId,
      fullName: 'User',
      email: ' User@Example.com ',
      role: 'teacher',
      passwordHash: 'secret-hash',
    });
    expect(JSON.stringify(created)).not.toContain('secret-hash');

    const user = await User.findById(created._id).populate('schoolId');
    expect(user.passwordHash).toBeUndefined();
    expect(user.schoolId).toBeNull();
    user.phone = '123';
    await user.save();

    const stored = await User.findById(created._id).select('+passwordHash');
    expect(stored).toMatchObject({
      schoolId,
      phone: '123',
      normalizedEmail: 'user@example.com',
      passwordHash: 'secret-hash',
    });
  });

  it('rejects values outside an enum', async () => {
    await expect(year({ status: 'unknown' })).rejects.toThrow('unsupported value');
  });
});
