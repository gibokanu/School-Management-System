import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';
import { AcademicYear } from '../models/AcademicYear.js';
import { AssessmentConfiguration } from '../models/AssessmentConfiguration.js';
import { ClassLevel } from '../models/ClassLevel.js';
import { GradingScale } from '../models/GradingScale.js';
import { Stream } from '../models/Stream.js';
import { Subject } from '../models/Subject.js';
import { Term } from '../models/Term.js';

export const SENIOR_CLASS_LEVELS = Object.freeze([
  { name: 'Senior 1', code: 'S1', order: 1 },
  { name: 'Senior 2', code: 'S2', order: 2 },
  { name: 'Senior 3', code: 'S3', order: 3 },
  { name: 'Senior 4', code: 'S4', order: 4 },
]);

function schoolIdOf(req) {
  if (!req.user.schoolId)
    throw new AppError('SCHOOL_CONTEXT_REQUIRED', 'School context is required.', 400);
  return req.user.schoolId;
}

function serialize(doc) {
  const json = doc.toJSON ? doc.toJSON() : doc;
  return { ...json, id: json._id?.toString() };
}

function assertDateOrder(startDate, endDate) {
  if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
    throw new AppError('INVALID_DATE_RANGE', 'Start date must be before end date.', 400);
  }
}

async function assertScoped(req, model, id) {
  const doc = await model.findOne({ _id: id, schoolId: schoolIdOf(req) });
  if (!doc) throw new AppError('NOT_FOUND', 'Record was not found.', 404);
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

export async function initializeSeniorClassLevels(req, context) {
  const schoolId = schoolIdOf(req);
  const created = [];
  for (const item of SENIOR_CLASS_LEVELS) {
    const existing = await ClassLevel.findOne({ schoolId, code: item.code });
    if (!existing) {
      const doc = await ClassLevel.create({
        ...item,
        schoolId,
        createdBy: req.user.sub,
        updatedBy: req.user.sub,
      });
      created.push(doc);
      await audit({
        req,
        context,
        action: AUDIT_ACTIONS.CLASS_LEVEL_CREATED,
        entityType: 'ClassLevel',
        doc,
        after: serialize(doc),
      });
    }
  }
  return created;
}

export async function listAcademicYears(req) {
  const records = await AcademicYear.find({ schoolId: schoolIdOf(req) }).sort({ startDate: -1 });
  return records.map(serialize);
}

export async function createAcademicYear(req, data, context) {
  assertDateOrder(data.startDate, data.endDate);
  const doc = await AcademicYear.create({
    ...data,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.ACADEMIC_YEAR_CREATED,
    entityType: 'AcademicYear',
    doc,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function updateAcademicYear(req, id, data, context) {
  const doc = await assertScoped(req, AcademicYear, id);
  const before = serialize(doc);
  assertDateOrder(data.startDate ?? doc.startDate, data.endDate ?? doc.endDate);
  Object.assign(doc, data, { updatedBy: req.user.sub });
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.ACADEMIC_YEAR_UPDATED,
    entityType: 'AcademicYear',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function changeAcademicYearStatus(req, id, status, context) {
  const doc = await assertScoped(req, AcademicYear, id);
  if (status === 'archived' && doc.status === 'active') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'An active academic year cannot be archived directly.',
      400,
    );
  }
  if (status === 'active') {
    await AcademicYear.updateMany(
      { schoolId: schoolIdOf(req), status: 'active' },
      { $set: { status: 'planned' } },
    );
  }
  if (status === 'closed') {
    const openTerms = await Term.countDocuments({
      schoolId: schoolIdOf(req),
      academicYearId: id,
      status: { $nin: ['closed', 'archived'] },
    });
    if (openTerms > 0 && !req.user.capabilities?.includes('academic-year:activate')) {
      throw new AppError(
        'OPEN_TERMS_EXIST',
        'All terms must be closed before closing the academic year.',
        400,
      );
    }
  }
  const before = serialize(doc);
  doc.status = status;
  doc.updatedBy = req.user.sub;
  await doc.save();
  const action = {
    active: AUDIT_ACTIONS.ACADEMIC_YEAR_ACTIVATED,
    closed: AUDIT_ACTIONS.ACADEMIC_YEAR_CLOSED,
    archived: AUDIT_ACTIONS.ACADEMIC_YEAR_ARCHIVED,
  }[status];
  await audit({
    req,
    context,
    action,
    entityType: 'AcademicYear',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function getRecord(req, model, id) {
  return serialize(await assertScoped(req, model, id));
}

export async function listModel(req, model, sort = { createdAt: -1 }) {
  const records = await model.find({ schoolId: schoolIdOf(req) }).sort(sort);
  return records.map(serialize);
}

async function assertTermRules(req, data, existingId) {
  assertDateOrder(data.startDate, data.endDate);
  const year = await assertScoped(req, AcademicYear, data.academicYearId);
  if (data.startDate < year.startDate || data.endDate > year.endDate) {
    throw new AppError(
      'TERM_OUTSIDE_ACADEMIC_YEAR',
      'Term dates must fall within the academic year.',
      400,
    );
  }
  const overlap = await Term.findOne({
    schoolId: schoolIdOf(req),
    academicYearId: data.academicYearId,
    _id: { $ne: existingId },
    status: { $ne: 'archived' },
    startDate: { $lte: data.endDate },
    endDate: { $gte: data.startDate },
  });
  if (overlap)
    throw new AppError(
      'TERM_DATES_OVERLAP',
      'Terms within one academic year must not overlap.',
      400,
    );
}

export async function createTerm(req, data, context) {
  await assertTermRules(req, data);
  const doc = await Term.create({
    ...data,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.TERM_CREATED,
    entityType: 'Term',
    doc,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function updateTerm(req, id, data, context) {
  const doc = await assertScoped(req, Term, id);
  const merged = { ...serialize(doc), ...data };
  await assertTermRules(req, merged, id);
  const before = serialize(doc);
  Object.assign(doc, data, { updatedBy: req.user.sub });
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.TERM_UPDATED,
    entityType: 'Term',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function changeTermStatus(req, id, status, context) {
  const doc = await assertScoped(req, Term, id);
  if (status === 'active') {
    await Term.updateMany(
      { schoolId: schoolIdOf(req), academicYearId: doc.academicYearId, status: 'active' },
      { $set: { status: 'planned' } },
    );
  }
  const before = serialize(doc);
  doc.status = status;
  doc.updatedBy = req.user.sub;
  await doc.save();
  const action = {
    active: AUDIT_ACTIONS.TERM_ACTIVATED,
    closed: AUDIT_ACTIONS.TERM_CLOSED,
    archived: AUDIT_ACTIONS.TERM_ARCHIVED,
  }[status];
  await audit({ req, context, action, entityType: 'Term', doc, before, after: serialize(doc) });
  return serialize(doc);
}

export async function createClassLevel(req, data, context) {
  const doc = await ClassLevel.create({
    ...data,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.CLASS_LEVEL_CREATED,
    entityType: 'ClassLevel',
    doc,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function createGeneric(req, model, data, action, entityType, context) {
  const doc = await model.create({
    ...data,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({ req, context, action, entityType, doc, after: serialize(doc) });
  return serialize(doc);
}

export async function updateGeneric(req, model, id, data, action, entityType, context) {
  const doc = await assertScoped(req, model, id);
  const before = serialize(doc);
  Object.assign(doc, data, { updatedBy: req.user.sub });
  await doc.save();
  await audit({ req, context, action, entityType, doc, before, after: serialize(doc) });
  return serialize(doc);
}

export async function archiveGeneric(req, model, id, action, entityType, context) {
  return updateGeneric(req, model, id, { status: 'archived' }, action, entityType, context);
}

function assertGradingBands(data) {
  if (data.passMark < 0 || data.passMark > 100)
    throw new AppError('INVALID_PASS_MARK', 'Pass mark must be between 0 and 100.', 400);
  const sorted = [...data.bands].sort((a, b) => a.min - b.min);
  for (let index = 0; index < sorted.length; index += 1) {
    const band = sorted[index];
    if (band.min > band.max)
      throw new AppError(
        'INVALID_GRADING_BAND',
        'Band minimum must be less than or equal to maximum.',
        400,
      );
    if (index > 0 && sorted[index - 1].max >= band.min) {
      throw new AppError('GRADING_BAND_OVERLAP', 'Grading bands must not overlap.', 400);
    }
  }
}

export async function createGradingScale(req, data, context) {
  assertGradingBands(data);
  if (data.isDefault)
    await GradingScale.updateMany(
      { schoolId: schoolIdOf(req), isDefault: true },
      { $set: { isDefault: false } },
    );
  return createGeneric(
    req,
    GradingScale,
    data,
    AUDIT_ACTIONS.GRADING_SCALE_CREATED,
    'GradingScale',
    context,
  );
}

export async function updateGradingScale(req, id, data, context) {
  const doc = await assertScoped(req, GradingScale, id);
  const merged = { ...serialize(doc), ...data };
  if (merged.bands) assertGradingBands(merged);
  if (data.isDefault)
    await GradingScale.updateMany(
      { schoolId: schoolIdOf(req), _id: { $ne: id }, isDefault: true },
      { $set: { isDefault: false } },
    );
  return updateGeneric(
    req,
    GradingScale,
    id,
    data,
    AUDIT_ACTIONS.GRADING_SCALE_UPDATED,
    'GradingScale',
    context,
  );
}

export async function activateGradingScale(req, id, context) {
  const doc = await assertScoped(req, GradingScale, id);
  const before = serialize(doc);
  await GradingScale.updateMany(
    { schoolId: schoolIdOf(req), _id: { $ne: id }, isDefault: true },
    { $set: { isDefault: false } },
  );
  doc.status = 'active';
  doc.isDefault = true;
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.GRADING_SCALE_ACTIVATED,
    entityType: 'GradingScale',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

function assertAssessmentComponents(data) {
  const total = data.components.reduce((sum, component) => sum + Number(component.weight), 0);
  if (total !== 100)
    throw new AppError(
      'INVALID_ASSESSMENT_WEIGHT',
      'Assessment component weights must total exactly 100.',
      400,
    );
  const codes = data.components.map((component) => component.code.trim().toUpperCase());
  if (new Set(codes).size !== codes.length) {
    throw new AppError(
      'DUPLICATE_COMPONENT_CODE',
      'Component codes must be unique within the configuration.',
      400,
    );
  }
}

export async function createAssessmentConfiguration(req, data, context) {
  assertAssessmentComponents(data);
  const payload = { ...data, totalWeight: 100 };
  if (data.isDefault) {
    await AssessmentConfiguration.updateMany(
      { schoolId: schoolIdOf(req), isDefault: true },
      { $set: { isDefault: false } },
    );
  }
  return createGeneric(
    req,
    AssessmentConfiguration,
    payload,
    AUDIT_ACTIONS.ASSESSMENT_CONFIG_CREATED,
    'AssessmentConfiguration',
    context,
  );
}

export async function updateAssessmentConfiguration(req, id, data, context) {
  const doc = await assertScoped(req, AssessmentConfiguration, id);
  const merged = { ...serialize(doc), ...data, components: data.components ?? doc.components };
  assertAssessmentComponents(merged);
  if (data.isDefault) {
    await AssessmentConfiguration.updateMany(
      { schoolId: schoolIdOf(req), _id: { $ne: id }, isDefault: true },
      { $set: { isDefault: false } },
    );
  }
  return updateGeneric(
    req,
    AssessmentConfiguration,
    id,
    { ...data, totalWeight: 100 },
    AUDIT_ACTIONS.ASSESSMENT_CONFIG_UPDATED,
    'AssessmentConfiguration',
    context,
  );
}

export const academicModels = {
  AcademicYear,
  Term,
  ClassLevel,
  Stream,
  Subject,
  GradingScale,
  AssessmentConfiguration,
};
