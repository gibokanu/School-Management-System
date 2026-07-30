import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';
import { AcademicYear } from '../../academics/models/AcademicYear.js';
import { ClassLevel } from '../../academics/models/ClassLevel.js';
import { Stream } from '../../academics/models/Stream.js';
import { Term } from '../../academics/models/Term.js';
import { ensureStudentFeeAccount } from '../../fees/services/finance.service.js';
import { Guardian } from '../models/Guardian.js';
import { Student } from '../models/Student.js';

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

async function audit({ req, context, action, entityType, doc, before, after }) {
  await recordAuditEvent({
    schoolId: schoolIdOf(req),
    actorId: req.user.sub,
    action,
    entityType,
    entityId: doc._id,
    before,
    after,
    ...context,
  });
}

function listQuery(req) {
  const filter = { schoolId: schoolIdOf(req) };
  for (const key of ['status', 'classLevelId', 'streamId']) {
    if (req.query[key]) filter[key] = req.query[key];
  }
  if (req.query.search) {
    filter.$or = [
      { admissionNumber: new RegExp(req.query.search, 'i') },
      { firstName: new RegExp(req.query.search, 'i') },
      { lastName: new RegExp(req.query.search, 'i') },
      { phone: new RegExp(req.query.search, 'i') },
    ];
  }
  return filter;
}

async function assertStudentReferences(req, data) {
  const schoolId = schoolIdOf(req);
  if (data.classLevelId) {
    await scoped(ClassLevel, req, data.classLevelId, 'Class level was not found.');
  }
  if (data.streamId) {
    const stream = await scoped(Stream, req, data.streamId, 'Stream was not found.');
    if (data.classLevelId && stream.classLevelId.toString() !== data.classLevelId.toString()) {
      throw new AppError(
        'STREAM_CLASS_MISMATCH',
        'Stream must belong to the selected class level.',
        400,
      );
    }
  }
  if (data.academicYearId) {
    await scoped(AcademicYear, req, data.academicYearId, 'Academic year was not found.');
  }
  if (data.termId) {
    const term = await scoped(Term, req, data.termId, 'Term was not found.');
    if (data.academicYearId && term.academicYearId.toString() !== data.academicYearId.toString()) {
      throw new AppError('TERM_YEAR_MISMATCH', 'Term must belong to the academic year.', 400);
    }
  }
  if (data.guardianIds?.length) {
    const count = await Guardian.countDocuments({ _id: { $in: data.guardianIds }, schoolId });
    if (count !== data.guardianIds.length) {
      throw new AppError('GUARDIAN_NOT_FOUND', 'One or more guardians were not found.', 400);
    }
  }
}

export async function listGuardians(req) {
  const records = await Guardian.find(listQuery(req)).sort({ lastName: 1, firstName: 1 });
  return records.map(serialize);
}

export async function createGuardian(req, data, context) {
  const doc = await Guardian.create({
    ...data,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.GUARDIAN_CREATED,
    entityType: 'Guardian',
    doc,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function updateGuardian(req, id, data, context) {
  const doc = await scoped(Guardian, req, id);
  const before = serialize(doc);
  Object.assign(doc, data, { updatedBy: req.user.sub });
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.GUARDIAN_UPDATED,
    entityType: 'Guardian',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function listStudents(req) {
  const records = await Student.find(listQuery(req))
    .populate('guardianIds', 'firstName lastName relationship phone')
    .sort({ admissionDate: -1, createdAt: -1 });
  return records.map(serialize);
}

export async function getStudent(req, id) {
  const doc = await Student.findOne({ _id: id, schoolId: schoolIdOf(req) }).populate(
    'guardianIds',
    'firstName lastName relationship phone',
  );
  if (!doc) throw new AppError('NOT_FOUND', 'Student was not found.', 404);
  return serialize(doc);
}

export async function admitStudent(req, data, context) {
  if (!data.guardianIds.length && !data.guardians.length) {
    throw new AppError('GUARDIAN_REQUIRED', 'At least one guardian is required.', 400);
  }
  await assertStudentReferences(req, data);

  const createdGuardians = [];
  for (const guardian of data.guardians) {
    createdGuardians.push(await createGuardian(req, guardian, context));
  }

  const guardianIds = [
    ...new Set([...data.guardianIds, ...createdGuardians.map((guardian) => guardian.id)]),
  ];
  const studentData = { ...data };
  delete studentData.guardians;
  const doc = await Student.create({
    ...studentData,
    guardianIds,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await ensureStudentFeeAccount(req, doc._id);
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.STUDENT_ADMITTED,
    entityType: 'Student',
    doc,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function updateStudent(req, id, data, context) {
  const doc = await scoped(Student, req, id, 'Student was not found.');
  const merged = { ...serialize(doc), ...data };
  await assertStudentReferences(req, merged);
  const before = serialize(doc);
  Object.assign(doc, data, { updatedBy: req.user.sub });
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.STUDENT_UPDATED,
    entityType: 'Student',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function archiveStudent(req, id, context) {
  const doc = await scoped(Student, req, id, 'Student was not found.');
  const before = serialize(doc);
  doc.status = 'archived';
  doc.updatedBy = req.user.sub;
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.STUDENT_ARCHIVED,
    entityType: 'Student',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}
