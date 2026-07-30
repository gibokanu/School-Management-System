import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse, validationErrorResponse } from '../../../utils/responses.js';
import {
  assessmentDefinitionSchema,
  assessmentDefinitionUpdateSchema,
  bulkMarksSchema,
  correctionSchema,
  marksQuerySchema,
  submitMarksSchema,
  teachingAssignmentSchema,
} from '../validation/assessment.schema.js';
import {
  correctMark,
  createAssessmentDefinition,
  createTeachingAssignment,
  listAssessmentDefinitions,
  listMarks,
  listTeachingAssignments,
  saveBulkMarks,
  submitMarks,
  updateAssessmentDefinition,
} from '../services/assessment.service.js';

function parse(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json(validationErrorResponse(parsed.error));
    return null;
  }
  return parsed.data;
}

export const assessmentController = Object.freeze({
  async assignments(req, res, next) {
    try {
      res.json(successResponse({ teachingAssignments: await listTeachingAssignments(req) }));
    } catch (error) {
      next(error);
    }
  },
  async createAssignment(req, res, next) {
    const data = parse(teachingAssignmentSchema, req.body, res);
    if (!data) return;
    try {
      const teachingAssignment = await createTeachingAssignment(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ teachingAssignment }));
    } catch (error) {
      next(error);
    }
  },
  async definitions(req, res, next) {
    try {
      res.json(successResponse({ assessmentDefinitions: await listAssessmentDefinitions(req) }));
    } catch (error) {
      next(error);
    }
  },
  async createDefinition(req, res, next) {
    const data = parse(assessmentDefinitionSchema, req.body, res);
    if (!data) return;
    try {
      const assessmentDefinition = await createAssessmentDefinition(
        req,
        data,
        getRequestContext(req),
      );
      res.status(201).json(successResponse({ assessmentDefinition }));
    } catch (error) {
      next(error);
    }
  },
  async updateDefinition(req, res, next) {
    const data = parse(assessmentDefinitionUpdateSchema, req.body, res);
    if (!data) return;
    try {
      const assessmentDefinition = await updateAssessmentDefinition(
        req,
        req.params.id,
        data,
        getRequestContext(req),
      );
      res.json(successResponse({ assessmentDefinition }));
    } catch (error) {
      next(error);
    }
  },
  async marks(req, res, next) {
    const filters = parse(marksQuerySchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse({ marks: await listMarks(req, filters) }));
    } catch (error) {
      next(error);
    }
  },
  async bulkMarks(req, res, next) {
    const data = parse(bulkMarksSchema, req.body, res);
    if (!data) return;
    try {
      const marks = await saveBulkMarks(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ marks }));
    } catch (error) {
      next(error);
    }
  },
  async submitMarks(req, res, next) {
    const data = parse(submitMarksSchema, req.body, res);
    if (!data) return;
    try {
      const marks = await submitMarks(req, data, getRequestContext(req));
      res.json(successResponse({ marks }));
    } catch (error) {
      next(error);
    }
  },
  async correctMark(req, res, next) {
    const data = parse(correctionSchema, req.body, res);
    if (!data) return;
    try {
      const mark = await correctMark(req, req.params.id, data, getRequestContext(req));
      res.json(successResponse({ mark }));
    } catch (error) {
      next(error);
    }
  },
});
