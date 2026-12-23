import { prisma } from '../../../db/prisma.js';
import { School, reserveReceiptSequence } from '../../../models/School.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';
import { AcademicYear } from '../../academics/models/AcademicYear.js';
import { ClassLevel } from '../../academics/models/ClassLevel.js';
import { Term } from '../../academics/models/Term.js';
import { Student } from '../../people/models/Student.js';
import { FeeLedgerEntry } from '../models/FeeLedgerEntry.js';
import { FeeStructure } from '../models/FeeStructure.js';
import { Payment } from '../models/Payment.js';
import { Receipt } from '../models/Receipt.js';
import { StudentFeeAccount } from '../models/StudentFeeAccount.js';

function schoolIdOf(reqOrContext) {
  const schoolId = reqOrContext.user?.schoolId ?? reqOrContext.schoolId;
  if (!schoolId) throw new AppError('SCHOOL_CONTEXT_REQUIRED', 'School context is required.', 400);
  return schoolId;
}

function actorIdOf(reqOrContext) {
  return reqOrContext.user?.sub ?? reqOrContext.actorId;
}

function serialize(doc) {
  const json = doc.toJSON ? doc.toJSON() : doc;
  return { ...json, id: json._id?.toString() };
}

async function scoped(model, req, id, message = 'Record was not found.') {
  const doc = await model.findOne({ _id: id, schoolId: schoolIdOf(req) });
  if (!doc) throw new AppError('NOT_FOUND', message, 404);
  return doc;
}

async function audit({ req, context = {}, action, entityType, doc, before, after, summary }) {
  await recordAuditEvent({
    schoolId: schoolIdOf(req),
    actorId: actorIdOf(req),
    action,
    entityType,
    entityId: doc?._id,
    before,
    after,
    summary,
    ...context,
  });
}

async function ensureReferences(req, data) {
  if (data.academicYearId)
    await scoped(AcademicYear, req, data.academicYearId, 'Academic year was not found.');
  if (data.termId) {
    const term = await scoped(Term, req, data.termId, 'Term was not found.');
    if (data.academicYearId && term.academicYearId.toString() !== data.academicYearId.toString()) {
      throw new AppError('TERM_YEAR_MISMATCH', 'Term must belong to the academic year.', 400);
    }
  }
  if (data.classLevelId)
    await scoped(ClassLevel, req, data.classLevelId, 'Class level was not found.');
}

async function student(req, studentId) {
  return scoped(Student, req, studentId, 'Student was not found.');
}

export async function ensureStudentFeeAccount(reqOrContext, studentId, options = {}) {
  const schoolId = schoolIdOf(reqOrContext);
  const actorId = actorIdOf(reqOrContext);
  const existing = await StudentFeeAccount.findOne({ schoolId, studentId });
  if (existing) return existing;
  const school = await School.findById(schoolId);
  const account = await StudentFeeAccount.create({
    schoolId,
    studentId,
    currency: options.currency ?? school?.currency ?? school?.defaultCurrency ?? 'SLE',
    openingBalance: options.openingBalance ?? 0,
    createdBy: actorId,
    updatedBy: actorId,
  });
  if (account.openingBalance > 0) {
    await FeeLedgerEntry.create({
      schoolId,
      studentId,
      accountId: account._id,
      type: 'opening_balance',
      description: 'Opening balance',
      debit: account.openingBalance,
      createdBy: actorId,
    });
  }
  await audit({
    req: reqOrContext,
    action: AUDIT_ACTIONS.FEE_ACCOUNT_CREATED,
    entityType: 'StudentFeeAccount',
    doc: account,
    after: serialize(account),
  });
  return account;
}

export async function accountBalance(req, studentId) {
  const account = await ensureStudentFeeAccount(req, studentId);
  const { debit, credit } = await FeeLedgerEntry.sum(
    { schoolId: account.schoolId, accountId: account._id },
    ['debit', 'credit'],
  );
  const rawBalance = Math.round((debit - credit) * 100) / 100;
  return { account, debit, credit, rawBalance, outstandingBalance: Math.max(0, rawBalance) };
}

export async function listFeeStructures(req) {
  const records = await FeeStructure.find({ schoolId: schoolIdOf(req) }).sort({
    effectiveFrom: -1,
  });
  return records.map(serialize);
}

export async function createFeeStructure(req, data, context) {
  await ensureReferences(req, data);
  if (data.effectiveTo && data.effectiveFrom >= data.effectiveTo) {
    throw new AppError(
      'INVALID_EFFECTIVE_DATES',
      'Effective from must be before effective to.',
      400,
    );
  }
  const doc = await FeeStructure.create({
    ...data,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.FEE_STRUCTURE_CREATED,
    entityType: 'FeeStructure',
    doc,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function updateFeeStructure(req, id, data, context) {
  const doc = await scoped(FeeStructure, req, id, 'Fee structure was not found.');
  await ensureReferences(req, { ...serialize(doc), ...data });
  const before = serialize(doc);
  Object.assign(doc, data, { updatedBy: req.user.sub });
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.FEE_STRUCTURE_UPDATED,
    entityType: 'FeeStructure',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

async function createLedgerEntry(req, data, context, action) {
  const target = await student(req, data.studentId);
  const account = await ensureStudentFeeAccount(req, target._id);
  const entry = await FeeLedgerEntry.create({
    schoolId: schoolIdOf(req),
    studentId: target._id,
    accountId: account._id,
    academicYearId: data.academicYearId,
    termId: data.termId,
    type: data.type,
    description: data.description,
    debit: data.debit ?? 0,
    credit: data.credit ?? 0,
    referenceType: data.referenceType,
    referenceId: data.referenceId,
    metadata: data.metadata ?? {},
    createdBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action,
    entityType: 'FeeLedgerEntry',
    doc: entry,
    after: serialize(entry),
  });
  return serialize(entry);
}

export async function assignFeeStructure(req, data, context) {
  const structure = await scoped(
    FeeStructure,
    req,
    data.feeStructureId,
    'Fee structure was not found.',
  );
  if (structure.status === 'archived')
    throw new AppError(
      'FEE_STRUCTURE_ARCHIVED',
      'Archived fee structures cannot be assigned.',
      400,
    );
  const students = data.studentIds?.length
    ? await Student.find({
        _id: { $in: data.studentIds },
        schoolId: schoolIdOf(req),
        status: 'active',
      })
    : await Student.find({
        schoolId: schoolIdOf(req),
        classLevelId: structure.classLevelId,
        status: 'active',
      });
  if (!students.length)
    throw new AppError('NO_STUDENTS_FOUND', 'No active students matched this fee assignment.', 400);
  const entries = [];
  const requiredItems = structure.items.filter((item) => !item.optional);
  for (const target of students) {
    for (const item of requiredItems) {
      entries.push(
        await createLedgerEntry(
          req,
          {
            studentId: target._id,
            academicYearId: structure.academicYearId,
            termId: structure.termId,
            type: 'charge',
            description: `${structure.name}: ${item.name}`,
            debit: item.amount,
            referenceType: 'FeeStructure',
            referenceId: structure._id,
            metadata: { category: item.category, chargeType: item.chargeType },
          },
          context,
          AUDIT_ACTIONS.CHARGE_CREATED,
        ),
      );
    }
  }
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.FEE_ASSIGNED,
    entityType: 'FeeStructure',
    doc: structure,
    summary: { students: students.length, charges: entries.length },
  });
  return entries;
}

export async function createCharge(req, data, context) {
  await ensureReferences(req, data);
  return createLedgerEntry(
    req,
    { ...data, type: 'charge', debit: data.amount, metadata: { category: data.category } },
    context,
    AUDIT_ACTIONS.CHARGE_CREATED,
  );
}

async function nextReceipt(req, payment, context) {
  const school = await reserveReceiptSequence(schoolIdOf(req));
  if (!school) throw new AppError('NOT_FOUND', 'School profile was not found.', 404);
  const settings = school.receiptSettings ?? {};
  const sequence = settings.nextSequence ?? 1;
  const padding = settings.sequencePadding ?? 6;
  const termToken = payment.termId ? 'T1' : 'T1';
  const receiptNumber = (settings.receiptPattern ?? '{SCHOOL_CODE}-{YEAR}-{TERM}-{SEQUENCE}')
    .replace('{SCHOOL_CODE}', school.code)
    .replace('{YEAR}', String(new Date(payment.paidAt).getUTCFullYear()))
    .replace('{TERM}', termToken)
    .replace('{SEQUENCE}', String(sequence).padStart(padding, '0'))
    .toUpperCase();
  const receipt = await Receipt.create({
    schoolId: school._id,
    studentId: payment.studentId,
    paymentId: payment._id,
    receiptNumber,
    sequence,
    amount: payment.amount,
    currency: payment.currency,
    issuedBy: req.user.sub,
  });
  await Payment.updateOne({ _id: payment._id }, { $set: { receiptId: receipt._id } });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.RECEIPT_ISSUED,
    entityType: 'Receipt',
    doc: receipt,
    after: serialize(receipt),
  });
  return receipt;
}

async function existingPaymentForKey(req, idempotencyKey) {
  if (!idempotencyKey) return null;
  const payment = await Payment.findOne({
    schoolId: schoolIdOf(req),
    idempotencyKey,
  });
  if (!payment) return null;
  const receipt = await Receipt.findOne({ paymentId: payment._id });
  return {
    payment: serialize(payment),
    receipt: receipt ? serialize(receipt) : null,
    idempotentReplay: true,
  };
}

export async function receivePayment(req, data, context) {
  await ensureReferences(req, data);
  const replay = await existingPaymentForKey(req, data.idempotencyKey);
  if (replay) return replay;
  const target = await student(req, data.studentId);
  const { account, outstandingBalance } = await accountBalance(req, target._id);
  if (data.amount > outstandingBalance) {
    throw new AppError(
      'OVERPAYMENT_NOT_ALLOWED',
      'Payment cannot exceed the outstanding balance.',
      400,
    );
  }
  const school = await School.findById(schoolIdOf(req));
  const payment = await Payment.create({
    schoolId: schoolIdOf(req),
    studentId: target._id,
    accountId: account._id,
    academicYearId: data.academicYearId,
    termId: data.termId,
    amount: data.amount,
    currency: school?.currency ?? school?.defaultCurrency ?? 'SLE',
    method: data.method,
    reference: data.reference,
    idempotencyKey: data.idempotencyKey,
    paidAt: data.paidAt ?? new Date(),
    receivedBy: req.user.sub,
  });
  await createLedgerEntry(
    req,
    {
      studentId: target._id,
      academicYearId: data.academicYearId,
      termId: data.termId,
      type: 'payment',
      description: `Payment received by ${data.method.replace('_', ' ')}`,
      credit: data.amount,
      referenceType: 'Payment',
      referenceId: payment._id,
    },
    context,
    AUDIT_ACTIONS.PAYMENT_RECEIVED,
  );
  const receipt = await nextReceipt(req, payment, context);
  return {
    payment: serialize({ ...payment.toJSON(), receiptId: receipt._id }),
    receipt: serialize(receipt),
    idempotentReplay: false,
  };
}

export async function applyDiscount(req, data, context) {
  const { outstandingBalance } = await accountBalance(req, data.studentId);
  const amount =
    data.discountType === 'percentage'
      ? Math.round(outstandingBalance * (data.value / 100) * 100) / 100
      : data.value;
  if (amount <= 0 || amount > outstandingBalance)
    throw new AppError('INVALID_DISCOUNT', 'Discount must reduce an existing balance.', 400);
  return createLedgerEntry(
    req,
    {
      ...data,
      type: 'discount',
      description: data.description ?? `Discount: ${data.reason}`,
      credit: amount,
      metadata: {
        discountType: data.discountType,
        value: data.value,
        reason: data.reason,
        approvalReference: data.approvalReference,
      },
    },
    context,
    AUDIT_ACTIONS.DISCOUNT_APPLIED,
  );
}

export async function approveWaiver(req, data, context) {
  const { outstandingBalance } = await accountBalance(req, data.studentId);
  const amount = data.waiverType === 'full' ? outstandingBalance : data.amount;
  if (!amount || amount <= 0 || amount > outstandingBalance)
    throw new AppError('INVALID_WAIVER', 'Waiver must reduce an existing balance.', 400);
  return createLedgerEntry(
    req,
    {
      ...data,
      type: 'waiver',
      description: `Waiver approved: ${data.reason}`,
      credit: amount,
      metadata: {
        waiverType: data.waiverType,
        reason: data.reason,
        approvalReference: data.approvalReference,
      },
    },
    context,
    AUDIT_ACTIONS.WAIVER_APPROVED,
  );
}

export async function createAdjustment(req, data, context) {
  if (data.direction === 'credit') {
    const { outstandingBalance } = await accountBalance(req, data.studentId);
    if (data.amount > outstandingBalance) {
      throw new AppError(
        'NEGATIVE_BALANCE_NOT_ALLOWED',
        'Credit adjustments cannot exceed the outstanding balance.',
        400,
      );
    }
  }
  const entry = await createLedgerEntry(
    req,
    {
      ...data,
      type: 'adjustment',
      description: `Adjustment: ${data.reason}`,
      debit: data.direction === 'debit' ? data.amount : 0,
      credit: data.direction === 'credit' ? data.amount : 0,
      metadata: { direction: data.direction, reason: data.reason },
    },
    context,
    AUDIT_ACTIONS.ADJUSTMENT_CREATED,
  );
  return entry;
}

export async function listAccounts(req) {
  const students = await Student.find({ schoolId: schoolIdOf(req), status: 'active' }).sort({
    admissionNumber: 1,
  });
  const schoolId = schoolIdOf(req);
  // Fetch every account and balance at once instead of querying per student.
  const [existing, totals] = await Promise.all([
    StudentFeeAccount.find({ schoolId }),
    prisma.$queryRaw`
      SELECT "accountId", SUM("debit")::float8 AS "debit", SUM("credit")::float8 AS "credit"
      FROM "FeeLedgerEntry"
      WHERE "schoolId" = ${schoolId}
      GROUP BY "accountId"`,
  ]);
  const accountByStudent = new Map(existing.map((account) => [account.studentId, account]));
  const totalsByAccount = new Map(totals.map((row) => [row.accountId, row]));
  const accounts = [];
  for (const target of students) {
    const account =
      accountByStudent.get(target._id) ?? (await ensureStudentFeeAccount(req, target._id));
    const { debit, credit } = totalsByAccount.get(account._id) ?? { debit: 0, credit: 0 };
    accounts.push({
      ...serialize(account),
      student: serialize(target),
      debit,
      credit,
      outstandingBalance: Math.max(0, Math.round((debit - credit) * 100) / 100),
    });
  }
  return accounts;
}

export async function studentStatement(req, studentId) {
  await student(req, studentId);
  const balance = await accountBalance(req, studentId);
  const ledger = await FeeLedgerEntry.find({ schoolId: schoolIdOf(req), studentId }).sort({
    entryDate: 1,
    createdAt: 1,
  });
  return {
    account: serialize(balance.account),
    summary: {
      debit: balance.debit,
      credit: balance.credit,
      outstandingBalance: balance.outstandingBalance,
    },
    ledger: ledger.map(serialize),
  };
}

export async function receipts(req) {
  const records = await Receipt.find({ schoolId: schoolIdOf(req) }).sort({ issuedAt: -1 });
  return records.map(serialize);
}

export async function financeDashboard(req) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const schoolId = schoolIdOf(req);
  const today = await Payment.sum({ schoolId, paidAt: { $gte: start } }, ['amount']);
  const allTime = await Payment.sum({ schoolId }, ['amount']);
  const accounts = await listAccounts(req);
  return {
    todaysCollections: today.amount,
    totalCollections: allTime.amount,
    outstandingBalances: accounts.reduce((sum, account) => sum + account.outstandingBalance, 0),
    studentsWithBalances: accounts.filter((account) => account.outstandingBalance > 0).length,
    paymentTrends: await prisma.$queryRaw`
      SELECT to_char("paidAt", 'YYYY-MM-DD') AS "_id", SUM("amount")::float8 AS "total"
      FROM "Payment"
      WHERE "schoolId" = ${schoolId}
      GROUP BY 1
      ORDER BY 1`,
  };
}

export async function financeReports(req, query) {
  if (query.studentId) return { studentStatement: await studentStatement(req, query.studentId) };
  const match = { schoolId: schoolIdOf(req) };
  if (query.termId) match.termId = query.termId;
  if (query.date) {
    const start = new Date(query.date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    match.paidAt = { $gte: start, $lt: end };
  }
  const payments = await Payment.find(match).sort({ paidAt: -1 });
  const accounts = await listAccounts(req);
  return {
    dailyCollection: payments.map(serialize),
    termCollection: payments.reduce((sum, payment) => sum + payment.amount, 0),
    outstandingBalances: accounts.filter((account) => account.outstandingBalance > 0),
  };
}
