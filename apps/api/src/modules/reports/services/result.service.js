import { School } from '../../../models/School.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';
import { ClassLevel } from '../../academics/models/ClassLevel.js';
import { Subject } from '../../academics/models/Subject.js';
import { AttendanceRecord } from '../../attendance/models/AttendanceRecord.js';
import { MarkRecord } from '../../assessments/models/MarkRecord.js';
import { Student } from '../../people/models/Student.js';
import { AcademicHistory } from '../models/AcademicHistory.js';
import { EnrollmentRecord } from '../models/EnrollmentRecord.js';
import { PromotionRecord } from '../models/PromotionRecord.js';
import { ReportCard } from '../models/ReportCard.js';
import { StudentResult } from '../models/StudentResult.js';

function schoolIdOf(req) {
  if (!req.user.schoolId)
    throw new AppError('SCHOOL_CONTEXT_REQUIRED', 'School context is required.', 400);
  return req.user.schoolId;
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

async function audit({ req, action, entityType, doc, before, after, summary, context = {} }) {
  await recordAuditEvent({
    schoolId: schoolIdOf(req),
    actorId: req.user.sub,
    action,
    entityType,
    entityId: doc?._id,
    before,
    after,
    summary,
    ...context,
  });
}

function decisionFor({ average, classLevelName }) {
  if (classLevelName === 'Senior 4' && average >= 50) return 'graduate';
  if (average >= 50) return 'promote';
  if (average >= 45) return 'conditional';
  return 'repeat';
}

function workflow(status, req, comment) {
  return { status, actorId: req.user.sub, comment };
}

export async function processResults(req, data, context) {
  const marks = await MarkRecord.find({
    schoolId: schoolIdOf(req),
    academicYearId: data.academicYearId,
    termId: data.termId,
    classLevelId: data.classLevelId,
    streamId: data.streamId,
    status: 'submitted',
  });
  if (!marks.length) throw new AppError('NO_SUBMITTED_MARKS', 'No submitted marks found.', 400);
  const classLevel = await scoped(ClassLevel, req, data.classLevelId, 'Class level was not found.');
  const subjects = await Subject.find({
    schoolId: schoolIdOf(req),
    _id: { $in: marks.map((m) => m.subjectId) },
  });
  const subjectMap = new Map(subjects.map((subject) => [subject._id.toString(), subject.name]));
  const byStudent = new Map();
  for (const mark of marks) {
    const list = byStudent.get(mark.studentId.toString()) ?? [];
    list.push(mark);
    byStudent.set(mark.studentId.toString(), list);
  }

  const saved = [];
  for (const [studentId, studentMarks] of byStudent.entries()) {
    const existing = await StudentResult.findOne({
      schoolId: schoolIdOf(req),
      studentId,
      academicYearId: data.academicYearId,
      termId: data.termId,
    });
    if (existing?.status === 'released') {
      throw new AppError(
        'RELEASED_RESULT_LOCKED',
        'Released results cannot be processed again without an amendment workflow.',
        400,
      );
    }
    const subjectResults = studentMarks.map((mark) => ({
      subjectId: mark.subjectId,
      subjectName: subjectMap.get(mark.subjectId.toString()) ?? 'Subject',
      markRecordId: mark._id,
      teacherId: mark.teacherId,
      componentMarks: mark.calculation.components,
      finalMark: mark.calculation.total,
      grade: mark.calculation.grade,
      remark: mark.calculation.remark,
      points: mark.calculation.points,
      gradingScaleSnapshot: mark.calculation.gradingScaleSnapshot,
      assessmentConfigurationSnapshot: mark.calculation.assessmentConfigurationSnapshot,
    }));
    const total = subjectResults.reduce((sum, subject) => sum + subject.finalMark, 0);
    const average = Math.round((total / subjectResults.length) * 100) / 100;
    const gpa = data.gpaEnabled
      ? Math.round(
          (subjectResults.reduce((sum, subject) => sum + (subject.points ?? 0), 0) /
            subjectResults.length) *
            100,
        ) / 100
      : undefined;
    const passStatus = average >= data.passMark ? 'pass' : 'fail';
    const promotionEligibility = decisionFor({ average, classLevelName: classLevel.name });
    const result = await StudentResult.findOneAndUpdate(
      {
        schoolId: schoolIdOf(req),
        studentId,
        academicYearId: data.academicYearId,
        termId: data.termId,
      },
      {
        $setOnInsert: { generatedBy: req.user.sub },
        $set: {
          schoolId: schoolIdOf(req),
          studentId,
          academicYearId: data.academicYearId,
          termId: data.termId,
          classLevelId: data.classLevelId,
          streamId: data.streamId,
          subjects: subjectResults,
          total,
          average,
          gpa,
          passStatus,
          promotionEligibility,
          status: 'draft',
        },
      },
      { new: true, upsert: true, runValidators: true },
    );
    saved.push(result);
  }
  if (data.rankingEnabled) {
    const ranked = [...saved].sort((a, b) => b.average - a.average);
    for (const [index, result] of ranked.entries()) {
      result.position = index + 1;
      await result.save();
    }
  }
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.RESULTS_SUBMITTED,
    entityType: 'StudentResult',
    doc: saved[0],
    summary: { processed: saved.length, status: 'draft' },
  });
  return saved.map(serialize);
}

export async function listResults(req, filters) {
  const results = await StudentResult.find({ schoolId: schoolIdOf(req), ...filters })
    .populate('studentId', 'admissionNumber firstName lastName')
    .sort({ average: -1 });
  return results.map(serialize);
}

async function transition(req, id, fromStatuses, status, action, comment, context) {
  const result = await scoped(StudentResult, req, id, 'Result was not found.');
  if (!fromStatuses.includes(result.status)) {
    throw new AppError(
      'INVALID_RESULT_TRANSITION',
      `Cannot move result from ${result.status} to ${status}.`,
      400,
    );
  }
  const before = serialize(result);
  result.status = status;
  result.workflowHistory.push(workflow(status, req, comment));
  if (status === 'released') result.releasedAt = new Date();
  await result.save();
  await audit({
    req,
    context,
    action,
    entityType: 'StudentResult',
    doc: result,
    before,
    after: serialize(result),
  });
  return serialize(result);
}

export const submitResult = (req, id, data, context) =>
  transition(
    req,
    id,
    ['draft'],
    'submitted',
    AUDIT_ACTIONS.RESULTS_SUBMITTED,
    data.comment,
    context,
  );
export const reviewResult = (req, id, data, context) =>
  transition(
    req,
    id,
    ['submitted'],
    'reviewed',
    AUDIT_ACTIONS.RESULTS_REVIEWED,
    data.comment,
    context,
  );
export const approveResult = (req, id, data, context) =>
  transition(
    req,
    id,
    ['reviewed'],
    'approved',
    AUDIT_ACTIONS.RESULTS_APPROVED,
    data.comment,
    context,
  );
export const releaseResult = (req, id, data, context) =>
  transition(
    req,
    id,
    ['approved'],
    'released',
    AUDIT_ACTIONS.RESULTS_RELEASED,
    data.comment,
    context,
  );

async function attendanceSummary(req, result) {
  const records = await AttendanceRecord.find({
    schoolId: schoolIdOf(req),
    studentId: result.studentId,
    termId: result.termId,
  });
  const attended = records.filter((r) => ['present', 'late'].includes(r.status)).length;
  return {
    total: records.length,
    attended,
    percentage: records.length ? Math.round((attended / records.length) * 10000) / 100 : 0,
  };
}

export async function generateReportCard(req, id, data, context) {
  const result = await scoped(StudentResult, req, id, 'Result was not found.');
  if (result.status !== 'released') {
    throw new AppError(
      'RESULT_NOT_RELEASED',
      'Report card can be generated only after release.',
      400,
    );
  }
  const existingReportCard = await ReportCard.findOne({
    schoolId: schoolIdOf(req),
    studentResultId: result._id,
  });
  if (existingReportCard) return serialize(existingReportCard);
  const [school, student] = await Promise.all([
    School.findById(schoolIdOf(req)),
    Student.findById(result.studentId),
  ]);
  result.teacherComment = data.teacherComment ?? result.teacherComment;
  result.headteacherComment = data.headteacherComment ?? result.headteacherComment;
  await result.save();
  const snapshot = {
    school: {
      name: school.name,
      code: school.code,
      logoUrl: school.logoUrl,
      stampUrl: school.stampUrl,
      reportCardSettings: school.reportCardSettings ?? {},
    },
    student: {
      admissionNumber: student.admissionNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      gender: student.gender,
    },
    classLevelId: result.classLevelId,
    streamId: result.streamId,
    subjects: result.subjects,
    total: result.total,
    average: result.average,
    gpa: result.gpa,
    position: result.position,
    passStatus: result.passStatus,
    promotionDecision: result.promotionEligibility,
    teacherComment: result.teacherComment,
    headteacherComment: result.headteacherComment,
    attendance: await attendanceSummary(req, result),
  };
  const reportCard = await ReportCard.findOneAndUpdate(
    { schoolId: schoolIdOf(req), studentResultId: result._id },
    {
      $setOnInsert: {
        schoolId: schoolIdOf(req),
        studentResultId: result._id,
        studentId: result.studentId,
        generatedBy: req.user.sub,
      },
      $set: { snapshot },
    },
    { new: true, upsert: true, runValidators: true },
  );
  await AcademicHistory.findOneAndUpdate(
    {
      schoolId: schoolIdOf(req),
      studentId: result.studentId,
      academicYearId: result.academicYearId,
      termId: result.termId,
    },
    {
      $setOnInsert: {
        schoolId: schoolIdOf(req),
        studentId: result.studentId,
        academicYearId: result.academicYearId,
        termId: result.termId,
        classLevelId: result.classLevelId,
        streamId: result.streamId,
        studentResultId: result._id,
        snapshot,
        createdBy: req.user.sub,
      },
    },
    { upsert: true },
  );
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.REPORT_CARD_GENERATED,
    entityType: 'ReportCard',
    doc: reportCard,
    after: serialize(reportCard),
  });
  return serialize(reportCard);
}

export async function executePromotion(req, data, context) {
  const records = [];
  for (const id of data.studentResultIds) {
    const result = await scoped(StudentResult, req, id, 'Result was not found.');
    if (result.status !== 'released')
      throw new AppError('RESULT_NOT_RELEASED', 'Promotion requires released results.', 400);
    const decision = result.promotionEligibility;
    if (decision !== 'graduate' && (!data.toAcademicYearId || !data.toClassLevelId)) {
      throw new AppError(
        'PROMOTION_TARGET_REQUIRED',
        'Promotion requires the next academic year and target class level.',
        400,
      );
    }
    const promotion = await PromotionRecord.create({
      schoolId: schoolIdOf(req),
      studentId: result.studentId,
      studentResultId: result._id,
      fromAcademicYearId: result.academicYearId,
      toAcademicYearId: decision === 'graduate' ? undefined : data.toAcademicYearId,
      fromClassLevelId: result.classLevelId,
      toClassLevelId: decision === 'repeat' ? result.classLevelId : data.toClassLevelId,
      streamId: result.streamId,
      decision,
      reason: data.reason,
      executedBy: req.user.sub,
    });
    if (decision !== 'graduate') {
      await EnrollmentRecord.create({
        schoolId: schoolIdOf(req),
        studentId: result.studentId,
        academicYearId: data.toAcademicYearId,
        classLevelId: decision === 'repeat' ? result.classLevelId : data.toClassLevelId,
        streamId: result.streamId,
        sourceResultId: result._id,
        decision,
        createdBy: req.user.sub,
      });
    }
    records.push(promotion);
  }
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.PROMOTION_EXECUTED,
    entityType: 'PromotionRecord',
    doc: records[0],
    summary: { count: records.length },
  });
  return records.map(serialize);
}

export async function analytics(req, filters) {
  const results = await StudentResult.find({
    schoolId: schoolIdOf(req),
    ...filters,
    status: { $in: ['approved', 'released'] },
  });
  const classAverage = results.length
    ? Math.round((results.reduce((s, r) => s + r.average, 0) / results.length) * 100) / 100
    : 0;
  const passRate = results.length
    ? Math.round((results.filter((r) => r.passStatus === 'pass').length / results.length) * 10000) /
      100
    : 0;
  const subjectPerformance = new Map();
  const teacherPerformance = new Map();
  for (const result of results) {
    for (const subject of result.subjects) {
      const current = subjectPerformance.get(subject.subjectName) ?? [];
      current.push(subject.finalMark);
      subjectPerformance.set(subject.subjectName, current);
      const teacherKey = subject.teacherId?.toString();
      if (teacherKey) {
        const teacherMarks = teacherPerformance.get(teacherKey) ?? [];
        teacherMarks.push(subject.finalMark);
        teacherPerformance.set(teacherKey, teacherMarks);
      }
    }
  }
  return {
    classAverage,
    passRate,
    topStudents: results
      .sort((a, b) => b.average - a.average)
      .slice(0, 5)
      .map(serialize),
    studentsAtRisk: results.filter((r) => r.passStatus === 'fail' || r.average < 45).map(serialize),
    subjectPerformance: [...subjectPerformance.entries()].map(([subjectName, marks]) => ({
      subjectName,
      average: Math.round((marks.reduce((s, m) => s + m, 0) / marks.length) * 100) / 100,
    })),
    teacherPerformanceSummaries: [...teacherPerformance.entries()].map(([teacherId, marks]) => ({
      teacherId,
      average: Math.round((marks.reduce((s, m) => s + m, 0) / marks.length) * 100) / 100,
      resultCount: marks.length,
    })),
  };
}
