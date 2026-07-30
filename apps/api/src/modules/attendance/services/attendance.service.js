import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';
import { AcademicYear } from '../../academics/models/AcademicYear.js';
import { ClassLevel } from '../../academics/models/ClassLevel.js';
import { Stream } from '../../academics/models/Stream.js';
import { Term } from '../../academics/models/Term.js';
import { Student } from '../../people/models/Student.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';

const ATTENDED_STATUSES = new Set(['present', 'late']);

function schoolIdOf(req) {
  if (!req.user.schoolId)
    throw new AppError('SCHOOL_CONTEXT_REQUIRED', 'School context is required.', 400);
  return req.user.schoolId;
}

function day(value) {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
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

async function audit({ req, context, action, doc, before, after, summary }) {
  await recordAuditEvent({
    schoolId: schoolIdOf(req),
    actorId: req.user.sub,
    action,
    entityType: 'AttendanceRecord',
    entityId: doc?._id,
    before,
    after,
    summary,
    ...context,
  });
}

async function assertRegisterScope(req, data) {
  const stream = await scoped(Stream, req, data.streamId, 'Stream was not found.');
  if (stream.classLevelId.toString() !== data.classLevelId.toString()) {
    throw new AppError('STREAM_CLASS_MISMATCH', 'Stream must belong to the class level.', 400);
  }
  await scoped(ClassLevel, req, data.classLevelId, 'Class level was not found.');
  if (data.academicYearId) await scoped(AcademicYear, req, data.academicYearId);
  if (data.termId) {
    const term = await scoped(Term, req, data.termId);
    if (data.academicYearId && term.academicYearId.toString() !== data.academicYearId.toString()) {
      throw new AppError('TERM_YEAR_MISMATCH', 'Term must belong to the academic year.', 400);
    }
  }
}

async function assertStudentsInRegister(req, data) {
  const ids = data.records.map((record) => record.studentId);
  const students = await Student.find({
    _id: { $in: ids },
    schoolId: schoolIdOf(req),
    classLevelId: data.classLevelId,
    streamId: data.streamId,
    status: 'active',
  });
  if (students.length !== new Set(ids).size) {
    throw new AppError(
      'STUDENT_SCOPE_MISMATCH',
      'All attendance students must be active in the selected class and stream.',
      400,
    );
  }
}

export async function listAttendance(req, filters) {
  const query = { schoolId: schoolIdOf(req) };
  if (filters.date) query.attendanceDate = day(filters.date);
  for (const key of ['classLevelId', 'streamId', 'studentId']) {
    if (filters[key]) query[key] = filters[key];
  }
  const records = await AttendanceRecord.find(query)
    .populate('studentId', 'admissionNumber firstName lastName')
    .sort({ attendanceDate: -1, createdAt: -1 });
  return records.map(serialize);
}

export async function bulkMarkAttendance(req, data, context) {
  await assertRegisterScope(req, data);
  await assertStudentsInRegister(req, data);
  const attendanceDate = day(data.attendanceDate);
  const saved = [];
  for (const item of data.records) {
    const update = {
      schoolId: schoolIdOf(req),
      studentId: item.studentId,
      classLevelId: data.classLevelId,
      streamId: data.streamId,
      academicYearId: data.academicYearId,
      termId: data.termId,
      attendanceDate,
      status: item.status,
      note: item.note,
      markedBy: req.user.sub,
    };
    const record = await AttendanceRecord.findOneAndUpdate(
      { schoolId: schoolIdOf(req), studentId: item.studentId, attendanceDate },
      { $set: update },
      { new: true, upsert: true, runValidators: true },
    );
    saved.push(record);
  }
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.ATTENDANCE_BULK_MARKED,
    doc: saved[0],
    summary: {
      attendanceDate,
      classLevelId: data.classLevelId,
      streamId: data.streamId,
      count: saved.length,
    },
  });
  return saved.map(serialize);
}

export async function correctAttendance(req, id, data, context) {
  const doc = await scoped(AttendanceRecord, req, id, 'Attendance record was not found.');
  const before = serialize(doc);
  const correction = {
    fromStatus: doc.status,
    toStatus: data.status,
    reason: data.reason,
    correctedBy: req.user.sub,
    correctedAt: new Date(),
  };
  doc.status = data.status;
  doc.correctionReason = data.reason;
  doc.correctedBy = req.user.sub;
  doc.correctedAt = correction.correctedAt;
  doc.corrections.push(correction);
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.ATTENDANCE_CORRECTED,
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

function percentage(numerator, denominator) {
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 10000) / 100;
}

function summarize(records) {
  const totals = {
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    sick: 0,
    total: records.length,
    attended: 0,
  };
  for (const record of records) {
    totals[record.status] += 1;
    if (ATTENDED_STATUSES.has(record.status)) totals.attended += 1;
  }
  return { ...totals, attendancePercentage: percentage(totals.attended, totals.total) };
}

export async function attendanceSummary(req, filters) {
  const query = { schoolId: schoolIdOf(req) };
  if (filters.date) query.attendanceDate = day(filters.date);
  if (filters.termId) query.termId = filters.termId;
  for (const key of ['classLevelId', 'streamId']) {
    if (filters[key]) query[key] = filters[key];
  }
  const records = await AttendanceRecord.find(query);
  const byStudent = new Map();
  for (const record of records) {
    const key = record.studentId.toString();
    const current = byStudent.get(key) ?? [];
    current.push(record);
    byStudent.set(key, current);
  }
  return {
    summary: summarize(records),
    students: [...byStudent.entries()].map(([studentId, studentRecords]) => ({
      studentId,
      ...summarize(studentRecords),
    })),
  };
}
