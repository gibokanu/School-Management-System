import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';
import { AssessmentConfiguration } from '../../academics/models/AssessmentConfiguration.js';
import { ClassLevel } from '../../academics/models/ClassLevel.js';
import { GradingScale } from '../../academics/models/GradingScale.js';
import { Stream } from '../../academics/models/Stream.js';
import { Subject } from '../../academics/models/Subject.js';
import { Term } from '../../academics/models/Term.js';
import { Student } from '../../people/models/Student.js';
import { AssessmentDefinition } from '../models/AssessmentDefinition.js';
import { MarkRecord } from '../models/MarkRecord.js';
import { TeachingAssignment } from '../models/TeachingAssignment.js';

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

async function audit({ req, context = {}, action, entityType, doc, before, after, summary }) {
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

async function assertBaseReferences(req, data) {
  if (data.termId) await scoped(Term, req, data.termId, 'Term was not found.');
  if (data.classLevelId)
    await scoped(ClassLevel, req, data.classLevelId, 'Class level was not found.');
  if (data.streamId) {
    const stream = await scoped(Stream, req, data.streamId, 'Stream was not found.');
    if (data.classLevelId && stream.classLevelId.toString() !== data.classLevelId.toString()) {
      throw new AppError('STREAM_CLASS_MISMATCH', 'Stream must belong to the class level.', 400);
    }
  }
  if (data.subjectId) {
    const subject = await scoped(Subject, req, data.subjectId, 'Subject was not found.');
    if (
      data.classLevelId &&
      subject.applicableClassLevelIds.length &&
      !subject.applicableClassLevelIds.some((id) => id.toString() === data.classLevelId.toString())
    ) {
      throw new AppError(
        'SUBJECT_CLASS_MISMATCH',
        'Subject is not configured for this class level.',
        400,
      );
    }
  }
}

async function assertTeacherAssignment(req, definition, teacherId = req.user.sub) {
  if (req.user.capabilities?.includes('teaching-assignment:manage')) return;
  const exists = await TeachingAssignment.findOne({
    schoolId: schoolIdOf(req),
    teacherId,
    academicYearId: definition.academicYearId,
    termId: definition.termId,
    classLevelId: definition.classLevelId,
    subjectId: definition.subjectId,
    status: 'active',
    $or: [{ streamId: definition.streamId }, { streamId: { $exists: false } }],
  });
  if (!exists) {
    throw new AppError(
      'TEACHING_ASSIGNMENT_REQUIRED',
      'Teacher is not assigned to this subject and class.',
      403,
    );
  }
}

export async function createTeachingAssignment(req, data, context) {
  await assertBaseReferences(req, data);
  const doc = await TeachingAssignment.create({
    ...data,
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.TEACHING_ASSIGNMENT_CREATED,
    entityType: 'TeachingAssignment',
    doc,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function listTeachingAssignments(req) {
  const filter = { schoolId: schoolIdOf(req) };
  if (!req.user.capabilities?.includes('teaching-assignment:manage'))
    filter.teacherId = req.user.sub;
  const records = await TeachingAssignment.find(filter).sort({ createdAt: -1 });
  return records.map(serialize);
}

export async function createAssessmentDefinition(req, data, context) {
  await assertBaseReferences(req, data);
  const config = await scoped(
    AssessmentConfiguration,
    req,
    data.assessmentConfigurationId,
    'Assessment configuration was not found.',
  );
  const gradingScale = await scoped(
    GradingScale,
    req,
    data.gradingScaleId,
    'Grading scale was not found.',
  );
  const doc = await AssessmentDefinition.create({
    ...data,
    maxScore: config.components.reduce((sum, component) => sum + component.maxScore, 0),
    schoolId: schoolIdOf(req),
    createdBy: req.user.sub,
    updatedBy: req.user.sub,
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.ASSESSMENT_DEFINITION_CREATED,
    entityType: 'AssessmentDefinition',
    doc,
    after: {
      ...serialize(doc),
      configSnapshot: serialize(config),
      gradingScaleSnapshot: serialize(gradingScale),
    },
  });
  return serialize(doc);
}

export async function updateAssessmentDefinition(req, id, data, context) {
  const doc = await scoped(AssessmentDefinition, req, id, 'Assessment definition was not found.');
  await assertBaseReferences(req, { ...serialize(doc), ...data });
  const before = serialize(doc);
  Object.assign(doc, data, { updatedBy: req.user.sub });
  await doc.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.ASSESSMENT_DEFINITION_UPDATED,
    entityType: 'AssessmentDefinition',
    doc,
    before,
    after: serialize(doc),
  });
  return serialize(doc);
}

export async function listAssessmentDefinitions(req) {
  const records = await AssessmentDefinition.find({ schoolId: schoolIdOf(req) }).sort({
    createdAt: -1,
  });
  return records.map(serialize);
}

function gradeFor(total, gradingScale) {
  return (
    gradingScale.bands.find((band) => total >= band.min && total <= band.max) ?? {
      grade: 'N/A',
      remark: 'No grading band configured',
    }
  );
}

function calculate(components, config, gradingScale) {
  const configByCode = new Map(config.components.map((component) => [component.code, component]));
  let weightedTotal = 0;
  let rawTotal = 0;
  let possibleWeight = 0;
  const componentResults = components.map((component) => {
    const configComponent = configByCode.get(component.code.toUpperCase());
    if (!configComponent) {
      throw new AppError('UNKNOWN_ASSESSMENT_COMPONENT', 'Mark component is not configured.', 400);
    }
    if (component.status === 'scored' && component.rawScore === undefined) {
      throw new AppError('RAW_SCORE_REQUIRED', 'Scored marks require a raw score.', 400);
    }
    if (component.rawScore > configComponent.maxScore) {
      throw new AppError(
        'MARK_EXCEEDS_MAX_SCORE',
        'Raw score exceeds configured maximum score.',
        400,
      );
    }
    const rawScore = component.status === 'scored' ? component.rawScore : null;
    const weightedScore =
      component.status === 'scored'
        ? (component.rawScore / configComponent.maxScore) * configComponent.weight
        : 0;
    if (component.status !== 'exempt') possibleWeight += configComponent.weight;
    rawTotal += rawScore ?? 0;
    weightedTotal += weightedScore;
    return {
      code: configComponent.code,
      rawScore,
      status: component.status,
      maxScore: configComponent.maxScore,
      weight: configComponent.weight,
      weightedScore: Math.round(weightedScore * 100) / 100,
    };
  });
  const normalizedTotal = possibleWeight ? (weightedTotal / possibleWeight) * 100 : 0;
  const roundedTotal = Math.round(normalizedTotal * 100) / 100;
  const band = gradeFor(roundedTotal, gradingScale);
  return {
    rawTotal,
    weightedTotal: Math.round(weightedTotal * 100) / 100,
    possibleWeight,
    total: roundedTotal,
    grade: band.grade,
    remark: band.remark,
    points: band.points,
    components: componentResults,
    assessmentConfigurationSnapshot: {
      id: config._id.toString(),
      name: config.name,
      components: config.components.map((component) => ({
        ...(component.toJSON?.() ?? component),
      })),
      totalWeight: config.totalWeight,
    },
    gradingScaleSnapshot: {
      id: gradingScale._id.toString(),
      name: gradingScale.name,
      bands: gradingScale.bands.map((bandItem) => ({ ...(bandItem.toJSON?.() ?? bandItem) })),
    },
  };
}

async function definitionContext(req, id) {
  const definition = await scoped(
    AssessmentDefinition,
    req,
    id,
    'Assessment definition was not found.',
  );
  const config = await scoped(
    AssessmentConfiguration,
    req,
    definition.assessmentConfigurationId,
    'Assessment configuration was not found.',
  );
  const gradingScale = await scoped(
    GradingScale,
    req,
    definition.gradingScaleId,
    'Grading scale was not found.',
  );
  return { definition, config, gradingScale };
}

async function assertStudentInDefinition(req, definition, studentId) {
  const student = await scoped(Student, req, studentId, 'Student was not found.');
  if (
    student.classLevelId.toString() !== definition.classLevelId.toString() ||
    student.streamId.toString() !== definition.streamId?.toString()
  ) {
    throw new AppError(
      'STUDENT_ASSESSMENT_SCOPE_MISMATCH',
      'Student is not in this assessment class and stream.',
      400,
    );
  }
  return student;
}

export async function saveBulkMarks(req, data, context) {
  const { definition, config, gradingScale } = await definitionContext(
    req,
    data.assessmentDefinitionId,
  );
  await assertTeacherAssignment(req, definition);
  const saved = [];
  for (const item of data.marks) {
    await assertStudentInDefinition(req, definition, item.studentId);
    const calculation = calculate(item.components, config, gradingScale);
    const existing = await MarkRecord.findOne({
      schoolId: schoolIdOf(req),
      assessmentDefinitionId: definition._id,
      studentId: item.studentId,
    });
    if (existing?.status === 'submitted' && data.status !== 'submitted') {
      throw new AppError(
        'SUBMITTED_MARKS_LOCKED',
        'Submitted marks require correction workflow.',
        400,
      );
    }
    const record = await MarkRecord.findOneAndUpdate(
      {
        schoolId: schoolIdOf(req),
        assessmentDefinitionId: definition._id,
        studentId: item.studentId,
      },
      {
        $set: {
          schoolId: schoolIdOf(req),
          assessmentDefinitionId: definition._id,
          studentId: item.studentId,
          subjectId: definition.subjectId,
          teacherId: req.user.sub,
          academicYearId: definition.academicYearId,
          termId: definition.termId,
          classLevelId: definition.classLevelId,
          streamId: definition.streamId,
          components: item.components,
          calculation,
          status: data.status,
          submittedAt: data.status === 'submitted' ? new Date() : existing?.submittedAt,
          submittedBy: data.status === 'submitted' ? req.user.sub : existing?.submittedBy,
          createdBy: existing?.createdBy ?? req.user.sub,
          updatedBy: req.user.sub,
        },
      },
      { new: true, upsert: true, runValidators: true },
    );
    saved.push(record);
  }
  await audit({
    req,
    context,
    action: data.status === 'submitted' ? AUDIT_ACTIONS.MARKS_SUBMITTED : AUDIT_ACTIONS.MARKS_SAVED,
    entityType: 'MarkRecord',
    doc: saved[0],
    summary: { assessmentDefinitionId: definition._id, count: saved.length, status: data.status },
  });
  return saved.map(serialize);
}

export async function submitMarks(req, data, context) {
  const { definition } = await definitionContext(req, data.assessmentDefinitionId);
  await assertTeacherAssignment(req, definition);
  const filter = {
    schoolId: schoolIdOf(req),
    assessmentDefinitionId: definition._id,
    ...(data.studentIds?.length ? { studentId: { $in: data.studentIds } } : {}),
  };
  const records = await MarkRecord.find(filter);
  if (!records.length) throw new AppError('NO_MARKS_FOUND', 'No draft marks found to submit.', 400);
  await MarkRecord.updateMany(filter, {
    $set: {
      status: 'submitted',
      submittedAt: new Date(),
      submittedBy: req.user.sub,
      updatedBy: req.user.sub,
    },
  });
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.MARKS_SUBMITTED,
    entityType: 'MarkRecord',
    doc: records[0],
    summary: { assessmentDefinitionId: definition._id, count: records.length },
  });
  return (await MarkRecord.find(filter)).map(serialize);
}

export async function correctMark(req, id, data, context) {
  const record = await scoped(MarkRecord, req, id, 'Mark record was not found.');
  const { config, gradingScale } = await definitionContext(req, record.assessmentDefinitionId);
  const before = serialize(record);
  const calculation = calculate(data.components, config, gradingScale);
  record.corrections.push({
    correctedBy: req.user.sub,
    reason: data.reason,
    before: { components: record.components, calculation: record.calculation },
    after: { components: data.components, calculation },
  });
  record.components = data.components;
  record.calculation = calculation;
  record.updatedBy = req.user.sub;
  await record.save();
  await audit({
    req,
    context,
    action: AUDIT_ACTIONS.MARKS_CORRECTED,
    entityType: 'MarkRecord',
    doc: record,
    before,
    after: serialize(record),
  });
  return serialize(record);
}

export async function listMarks(req, filters) {
  const query = { schoolId: schoolIdOf(req), ...filters };
  const records = await MarkRecord.find(query)
    .populate('studentId', 'admissionNumber firstName lastName')
    .sort({ updatedAt: -1 });
  return records.map(serialize);
}
