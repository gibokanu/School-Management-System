import mongoose from 'mongoose';

import { AuditLog } from '../../../models/AuditLog.js';
import { School } from '../../../models/School.js';
import { User } from '../../../models/User.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';
import { AcademicYear } from '../../academics/models/AcademicYear.js';
import { ClassLevel } from '../../academics/models/ClassLevel.js';
import { Stream } from '../../academics/models/Stream.js';
import { Subject } from '../../academics/models/Subject.js';
import { Term } from '../../academics/models/Term.js';
import { AttendanceRecord } from '../../attendance/models/AttendanceRecord.js';
import { MarkRecord } from '../../assessments/models/MarkRecord.js';
import { FeeLedgerEntry } from '../../fees/models/FeeLedgerEntry.js';
import { Payment } from '../../fees/models/Payment.js';
import { Student } from '../../people/models/Student.js';
import { AcademicHistory } from '../../reports/models/AcademicHistory.js';
import { PromotionRecord } from '../../reports/models/PromotionRecord.js';
import { StudentResult } from '../../reports/models/StudentResult.js';
import { BackupRecord } from '../models/BackupRecord.js';
import { OperationalEvent } from '../models/OperationalEvent.js';

const dashboardCache = new Map();

function schoolIdOf(req) {
  if (!req.user.schoolId)
    throw new AppError('SCHOOL_CONTEXT_REQUIRED', 'School context is required.', 400);
  return req.user.schoolId;
}

function serialize(doc) {
  const json = doc?.toJSON ? doc.toJSON() : doc;
  return { ...json, id: json?._id?.toString() };
}

function compactFilters(filters) {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
  );
}

function baseMatch(req, filters = {}) {
  return compactFilters({
    schoolId: schoolIdOf(req),
    academicYearId: filters.academicYearId,
    termId: filters.termId,
    classLevelId: filters.classLevelId,
    streamId: filters.streamId,
    subjectId: filters.subjectId,
    status: filters.status,
  });
}

function pagination(filters) {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 25;
  return { page, limit, skip: (page - 1) * limit };
}

function sortFor(filters, allowed, fallback = 'createdAt') {
  const sortBy = allowed.includes(filters.sortBy) ? filters.sortBy : fallback;
  return { [sortBy]: filters.sortDirection === 'asc' ? 1 : -1 };
}

async function paginate(model, match, filters, sort) {
  const { page, limit, skip } = pagination(filters);
  const [rows, total] = await Promise.all([
    model.find(match).sort(sort).skip(skip).limit(limit).lean(),
    model.countDocuments(match),
  ]);
  return { rows, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
}

async function audit(req, action, summary, context = {}) {
  await recordAuditEvent({
    schoolId: schoolIdOf(req),
    actorId: req.user.sub,
    action,
    entityType: 'Platform',
    summary,
    ...context,
  });
}

async function financeSummary(req) {
  const schoolId = new mongoose.Types.ObjectId(schoolIdOf(req).toString());
  const [collections, balances] = await Promise.all([
    Payment.aggregate([
      { $match: { schoolId } },
      { $group: { _id: null, amount: { $sum: '$amount' } } },
    ]),
    FeeLedgerEntry.aggregate([
      { $match: { schoolId } },
      {
        $group: {
          _id: '$studentId',
          debit: { $sum: '$debit' },
          credit: { $sum: '$credit' },
        },
      },
      {
        $group: {
          _id: null,
          outstanding: { $sum: { $max: [{ $subtract: ['$debit', '$credit'] }, 0] } },
          studentsWithBalances: {
            $sum: { $cond: [{ $gt: [{ $subtract: ['$debit', '$credit'] }, 0] }, 1, 0] },
          },
        },
      },
    ]),
  ]);
  return {
    collections: collections[0]?.amount ?? 0,
    outstandingBalances: balances[0]?.outstanding ?? 0,
    studentsWithBalances: balances[0]?.studentsWithBalances ?? 0,
  };
}

async function attendanceSummary(req) {
  const schoolId = schoolIdOf(req);
  const [total, present, late] = await Promise.all([
    AttendanceRecord.countDocuments({ schoolId }),
    AttendanceRecord.countDocuments({ schoolId, status: 'present' }),
    AttendanceRecord.countDocuments({ schoolId, status: 'late' }),
  ]);
  return {
    records: total,
    attendancePercentage: total ? Math.round(((present + late) / total) * 10000) / 100 : 0,
  };
}

async function academicSummary(req) {
  const schoolId = schoolIdOf(req);
  const [results, released, promotions] = await Promise.all([
    StudentResult.find({ schoolId, status: { $in: ['approved', 'released'] } }).lean(),
    StudentResult.countDocuments({ schoolId, status: 'released' }),
    PromotionRecord.countDocuments({ schoolId }),
  ]);
  const passRate = results.length
    ? Math.round(
        (results.filter((result) => result.passStatus === 'pass').length / results.length) * 10000,
      ) / 100
    : 0;
  return { passRate, releasedResults: released, promotions };
}

function roleFocus(role) {
  const map = {
    super_admin: 'Platform estate, audit posture, backups, and cross-school readiness.',
    school_admin: 'School configuration, users, operational health, and all school KPIs.',
    headteacher: 'Attendance, academic performance, result release, and school activity.',
    academic_admin: 'Assessment completion, pass rates, result workflow, and promotion readiness.',
    bursar: 'Collections, outstanding balances, fee reports, and receipt activity.',
    bursar_cashier: 'Collections, outstanding balances, fee reports, and receipt activity.',
    cashier: 'Daily collections, receipt activity, and student balances.',
    finance_manager: 'Collections, balances, finance reports, and audit activity.',
    registrar: 'Enrollment, admissions, class/stream distribution, and student status changes.',
    teacher: 'Assigned teaching activity, attendance, marks, and result submission status.',
    class_teacher: 'Class attendance, student lists, report cards, and progression readiness.',
  };
  return map[role] ?? 'Operational overview.';
}

export async function dashboard(req) {
  const cacheKey = `${schoolIdOf(req)}:${req.user.role}`;
  const cached = dashboardCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const [enrollment, users, finance, attendance, academics, recentActivity] = await Promise.all([
    Student.countDocuments({ schoolId: schoolIdOf(req), status: 'active' }),
    User.countDocuments({ schoolId: schoolIdOf(req), status: 'active' }),
    financeSummary(req),
    attendanceSummary(req),
    academicSummary(req),
    AuditLog.find({ schoolId: schoolIdOf(req) })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);
  const value = {
    role: req.user.role,
    focus: roleFocus(req.user.role),
    kpis: {
      enrollment,
      activeUsers: users,
      attendancePercentage: attendance.attendancePercentage,
      collections: finance.collections,
      outstandingBalances: finance.outstandingBalances,
      studentsWithBalances: finance.studentsWithBalances,
      passRate: academics.passRate,
      releasedResults: academics.releasedResults,
      promotions: academics.promotions,
    },
    recentActivity: recentActivity.map(serialize),
  };
  dashboardCache.set(cacheKey, { value, expiresAt: Date.now() + 30_000 });
  return value;
}

export async function enrollmentReport(req, filters) {
  const match = baseMatch(req, filters);
  const { rows, meta } = await paginate(
    Student,
    match,
    filters,
    sortFor(filters, ['createdAt', 'admissionDate', 'lastName', 'status'], 'createdAt'),
  );
  return {
    columns: ['admissionNumber', 'firstName', 'lastName', 'gender', 'status'],
    rows: rows.map((student) => ({
      id: student._id.toString(),
      admissionNumber: student.admissionNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      gender: student.gender,
      status: student.status,
    })),
    meta,
  };
}

export async function attendanceReport(req, filters) {
  const match = baseMatch(req, filters);
  const { rows, meta } = await paginate(
    AttendanceRecord,
    match,
    filters,
    sortFor(filters, ['attendanceDate', 'status', 'createdAt'], 'attendanceDate'),
  );
  return {
    columns: ['attendanceDate', 'studentId', 'status', 'note'],
    rows: rows.map((record) => ({
      id: record._id.toString(),
      attendanceDate: record.attendanceDate?.toISOString().slice(0, 10),
      studentId: record.studentId?.toString(),
      status: record.status,
      note: record.note ?? '',
    })),
    meta,
  };
}

export async function financeReport(req, filters) {
  const match = baseMatch(req, filters);
  delete match.status;
  if (filters.status) match.type = filters.status;
  const { rows, meta } = await paginate(
    FeeLedgerEntry,
    match,
    filters,
    sortFor(filters, ['entryDate', 'type', 'debit', 'credit'], 'entryDate'),
  );
  return {
    columns: ['entryDate', 'studentId', 'type', 'description', 'debit', 'credit'],
    rows: rows.map((entry) => ({
      id: entry._id.toString(),
      entryDate: entry.entryDate?.toISOString().slice(0, 10),
      studentId: entry.studentId?.toString(),
      type: entry.type,
      description: entry.description,
      debit: entry.debit,
      credit: entry.credit,
    })),
    meta,
  };
}

export async function academicPerformanceReport(req, filters) {
  const match = baseMatch(req, filters);
  const { rows, meta } = await paginate(
    StudentResult,
    match,
    filters,
    sortFor(filters, ['average', 'total', 'position', 'createdAt'], 'average'),
  );
  return {
    columns: ['studentId', 'status', 'total', 'average', 'position', 'passStatus'],
    rows: rows.map((result) => ({
      id: result._id.toString(),
      studentId: result.studentId?.toString(),
      status: result.status,
      total: result.total,
      average: result.average,
      position: result.position ?? '',
      passStatus: result.passStatus,
    })),
    meta,
  };
}

export async function promotionReport(req, filters) {
  const match = compactFilters({
    schoolId: schoolIdOf(req),
    fromAcademicYearId: filters.academicYearId,
    decision: filters.status,
  });
  const { rows, meta } = await paginate(
    PromotionRecord,
    match,
    filters,
    sortFor(filters, ['createdAt', 'decision'], 'createdAt'),
  );
  return {
    columns: ['studentId', 'decision', 'fromAcademicYearId', 'toAcademicYearId', 'reason'],
    rows: rows.map((promotion) => ({
      id: promotion._id.toString(),
      studentId: promotion.studentId?.toString(),
      decision: promotion.decision,
      fromAcademicYearId: promotion.fromAcademicYearId?.toString(),
      toAcademicYearId: promotion.toAcademicYearId?.toString() ?? '',
      reason: promotion.reason ?? '',
    })),
    meta,
  };
}

export async function auditReport(req, filters) {
  const match = compactFilters({
    schoolId: schoolIdOf(req),
    action: filters.action ?? filters.status,
    actorId: filters.actorId,
  });
  const { rows, meta } = await paginate(
    AuditLog,
    match,
    filters,
    sortFor(filters, ['createdAt', 'action', 'entityType'], 'createdAt'),
  );
  return {
    columns: ['createdAt', 'actorId', 'action', 'entityType', 'reason'],
    rows: rows.map((entry) => ({
      id: entry._id.toString(),
      createdAt: entry.createdAt?.toISOString(),
      actorId: entry.actorId?.toString() ?? '',
      action: entry.action,
      entityType: entry.entityType,
      reason: entry.reason ?? '',
    })),
    meta,
  };
}

export async function report(req, type, filters) {
  const handlers = {
    'student-enrollment': enrollmentReport,
    attendance: attendanceReport,
    finance: financeReport,
    'academic-performance': academicPerformanceReport,
    promotion: promotionReport,
    audit: auditReport,
  };
  const handler = handlers[type];
  if (!handler) throw new AppError('INVALID_REPORT_TYPE', 'Report type is not supported.', 400);
  return handler(req, filters);
}

function escapeCsv(value) {
  const text = value === undefined || value === null ? '' : String(value);
  if (!/[",\n]/.test(text)) return text;
  return `"${text.replaceAll('"', '""')}"`;
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function serializeReport(reportData, format) {
  if (format === 'csv') {
    return [
      reportData.columns.map(escapeCsv).join(','),
      ...reportData.rows.map((row) =>
        reportData.columns.map((column) => escapeCsv(row[column])).join(','),
      ),
    ].join('\n');
  }
  const header = reportData.columns
    .map((column) => `<Cell><Data ss:Type="String">${escapeXml(column)}</Data></Cell>`)
    .join('');
  const rows = reportData.rows
    .map(
      (row) =>
        `<Row>${reportData.columns
          .map((column) => `<Cell><Data ss:Type="String">${escapeXml(row[column])}</Data></Cell>`)
          .join('')}</Row>`,
    )
    .join('');
  return `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Report"><Table><Row>${header}</Row>${rows}</Table></Worksheet>
</Workbook>`;
}

export async function exportReport(req, type, filters, format, context) {
  const data = await report(req, type, { ...filters, page: 1, limit: filters.limit ?? 100 });
  await audit(
    req,
    AUDIT_ACTIONS.REPORT_EXPORTED,
    { type, format, rows: data.rows.length },
    context,
  );
  return {
    body: serializeReport(data, format),
    filename: `${type}.${format === 'csv' ? 'csv' : 'xls'}`,
    contentType: format === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.ms-excel',
  };
}

export async function getPlatformConfig(req) {
  const school = await School.findById(schoolIdOf(req)).lean();
  return {
    featureFlags: school.featureFlags ?? {},
    maintenanceMode: school.maintenanceMode ?? {},
    platformSettings: school.platformSettings ?? {},
  };
}

export async function updatePlatformConfig(req, data, context) {
  const school = await School.findById(schoolIdOf(req));
  const before = await getPlatformConfig(req);
  for (const key of ['featureFlags', 'maintenanceMode', 'platformSettings']) {
    if (data[key]) school.set(key, { ...school[key]?.toObject?.(), ...data[key] });
  }
  await school.save();
  const after = await getPlatformConfig(req);
  await recordAuditEvent({
    schoolId: schoolIdOf(req),
    actorId: req.user.sub,
    action: AUDIT_ACTIONS.PLATFORM_CONFIG_UPDATED,
    entityType: 'School',
    entityId: school._id,
    before,
    after,
    ...context,
  });
  await OperationalEvent.create({
    schoolId: schoolIdOf(req),
    category: 'configuration',
    message: 'Platform configuration was updated.',
    createdBy: req.user.sub,
    metadata: after,
  });
  dashboardCache.clear();
  return after;
}

export async function auditSearch(req, filters) {
  return auditReport(req, filters);
}

export async function userActivity(req, filters) {
  const match = compactFilters({ schoolId: schoolIdOf(req), actorId: filters.actorId });
  const { rows, meta } = await paginate(
    AuditLog,
    match,
    filters,
    sortFor(filters, ['createdAt', 'action'], 'createdAt'),
  );
  return { activity: rows.map(serialize), meta };
}

export async function events(req, filters) {
  const match = compactFilters({ schoolId: schoolIdOf(req), severity: filters.status });
  const { rows, meta } = await paginate(
    OperationalEvent,
    match,
    filters,
    sortFor(filters, ['createdAt', 'severity', 'category'], 'createdAt'),
  );
  return { events: rows.map(serialize), meta };
}

export async function systemHealth(req) {
  const [school, activeUsers, latestBackup, latestAudit] = await Promise.all([
    School.findById(schoolIdOf(req)).lean(),
    User.countDocuments({ schoolId: schoolIdOf(req), status: 'active' }),
    BackupRecord.findOne({ schoolId: schoolIdOf(req) })
      .sort({ requestedAt: -1 })
      .lean(),
    AuditLog.findOne({ schoolId: schoolIdOf(req) })
      .sort({ createdAt: -1 })
      .lean(),
  ]);
  return {
    status: school?.maintenanceMode?.enabled ? 'maintenance' : 'healthy',
    database: 'connected',
    maintenanceMode: school?.maintenanceMode ?? {},
    activeUsers,
    latestBackup: latestBackup ? serialize(latestBackup) : null,
    latestAuditAt: latestAudit?.createdAt ?? null,
  };
}

export async function initiateBackup(req, context) {
  const backup = await BackupRecord.create({
    schoolId: schoolIdOf(req),
    type: 'database',
    status: 'queued',
    requestedBy: req.user.sub,
    metadata: {
      note: 'Local backup request recorded. Cloud backup integration is out of scope for MVP 1.',
    },
  });
  await audit(req, AUDIT_ACTIONS.BACKUP_INITIATED, { backupId: backup._id }, context);
  await OperationalEvent.create({
    schoolId: schoolIdOf(req),
    category: 'backup',
    message: 'Database backup request was queued.',
    createdBy: req.user.sub,
    metadata: { backupId: backup._id },
  });
  return serialize(backup);
}

export async function backupHistory(req, filters) {
  const { rows, meta } = await paginate(
    BackupRecord,
    { schoolId: schoolIdOf(req) },
    filters,
    sortFor(filters, ['requestedAt', 'status', 'type'], 'requestedAt'),
  );
  return { backups: rows.map(serialize), meta };
}

export async function restorePlaceholder(req, data, context) {
  const record = await BackupRecord.create({
    schoolId: schoolIdOf(req),
    type: 'database',
    status: 'restore_placeholder',
    requestedBy: req.user.sub,
    metadata: {
      backupId: data.backupId,
      reason: data.reason,
      note: 'Restore execution is intentionally a placeholder pending operational approval.',
    },
  });
  await audit(req, AUDIT_ACTIONS.RESTORE_PLACEHOLDER_CREATED, { reason: data.reason }, context);
  return serialize(record);
}

export async function exportConfiguration(req, context) {
  const config = await getPlatformConfig(req);
  await audit(
    req,
    AUDIT_ACTIONS.CONFIGURATION_EXPORTED,
    { sections: Object.keys(config) },
    context,
  );
  return config;
}

export async function importConfiguration(req, data, context) {
  const { reason, ...config } = data;
  const updated = await updatePlatformConfig(req, config, context);
  await audit(req, AUDIT_ACTIONS.CONFIGURATION_IMPORTED, { reason }, context);
  return updated;
}

export async function validationUtilities(req, context) {
  const schoolId = schoolIdOf(req);
  const [studentsWithoutYear, inactiveClassRefs, marksWithoutResults] = await Promise.all([
    Student.countDocuments({ schoolId, academicYearId: { $exists: false } }),
    Student.countDocuments({ schoolId, status: 'active', classLevelId: { $exists: false } }),
    MarkRecord.countDocuments({ schoolId, status: 'submitted' }),
  ]);
  const checks = [
    {
      code: 'students-without-academic-year',
      severity: studentsWithoutYear ? 'warning' : 'info',
      count: studentsWithoutYear,
    },
    {
      code: 'students-without-class',
      severity: inactiveClassRefs ? 'critical' : 'info',
      count: inactiveClassRefs,
    },
    { code: 'submitted-mark-records', severity: 'info', count: marksWithoutResults },
  ];
  await audit(req, AUDIT_ACTIONS.DATA_VALIDATION_RUN, { checks: checks.length }, context);
  return { checks };
}

export async function rolloverPreview(req, data, context) {
  const schoolId = schoolIdOf(req);
  const [year, nextYear, activeStudents, classLevels, streams, terms, subjects, histories] =
    await Promise.all([
      AcademicYear.findOne({ _id: data.fromAcademicYearId, schoolId }).lean(),
      data.toAcademicYearId
        ? AcademicYear.findOne({ _id: data.toAcademicYearId, schoolId }).lean()
        : null,
      Student.countDocuments({
        schoolId,
        academicYearId: data.fromAcademicYearId,
        status: 'active',
      }),
      ClassLevel.countDocuments({ schoolId, status: 'active' }),
      Stream.countDocuments({ schoolId, status: 'active' }),
      Term.countDocuments({ schoolId, academicYearId: data.fromAcademicYearId }),
      Subject.countDocuments({ schoolId, status: 'active' }),
      AcademicHistory.countDocuments({ schoolId, academicYearId: data.fromAcademicYearId }),
    ]);
  if (!year) throw new AppError('ACADEMIC_YEAR_NOT_FOUND', 'Academic year was not found.', 404);
  await audit(
    req,
    AUDIT_ACTIONS.ROLLOVER_PREVIEWED,
    { fromAcademicYearId: data.fromAcademicYearId },
    context,
  );
  return {
    fromAcademicYear: year.name,
    toAcademicYear: nextYear?.name ?? 'Not selected',
    readiness: {
      activeStudents,
      classLevels,
      streams,
      terms,
      subjects,
      academicHistoryRecords: histories,
    },
    actions: [
      'Review released results and promotion records.',
      'Confirm next academic year and terms.',
      'Prepare enrollment records for promoted students.',
      'Keep historical records immutable.',
    ],
  };
}
