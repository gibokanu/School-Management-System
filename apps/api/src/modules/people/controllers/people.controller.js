import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse, validationErrorResponse } from '../../../utils/responses.js';
import {
  guardianCreateSchema,
  guardianUpdateSchema,
  studentAdmissionSchema,
  studentUpdateSchema,
} from '../validation/people.schema.js';
import {
  admitStudent,
  archiveStudent,
  createGuardian,
  getStudent,
  listGuardians,
  listStudents,
  updateGuardian,
  updateStudent,
} from '../services/people.service.js';

function parse(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json(validationErrorResponse(parsed.error));
    return null;
  }
  return parsed.data;
}

export const guardianController = Object.freeze({
  async list(req, res, next) {
    try {
      res.json(successResponse({ guardians: await listGuardians(req) }));
    } catch (error) {
      next(error);
    }
  },
  async create(req, res, next) {
    const data = parse(guardianCreateSchema, req.body, res);
    if (!data) return;
    try {
      const guardian = await createGuardian(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ guardian }));
    } catch (error) {
      next(error);
    }
  },
  async update(req, res, next) {
    const data = parse(guardianUpdateSchema, req.body, res);
    if (!data) return;
    try {
      const guardian = await updateGuardian(req, req.params.id, data, getRequestContext(req));
      res.json(successResponse({ guardian }));
    } catch (error) {
      next(error);
    }
  },
});

export const studentController = Object.freeze({
  async list(req, res, next) {
    try {
      res.json(successResponse({ students: await listStudents(req) }));
    } catch (error) {
      next(error);
    }
  },
  async get(req, res, next) {
    try {
      res.json(successResponse({ student: await getStudent(req, req.params.id) }));
    } catch (error) {
      next(error);
    }
  },
  async admit(req, res, next) {
    const data = parse(studentAdmissionSchema, req.body, res);
    if (!data) return;
    try {
      const student = await admitStudent(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ student }));
    } catch (error) {
      next(error);
    }
  },
  async update(req, res, next) {
    const data = parse(studentUpdateSchema, req.body, res);
    if (!data) return;
    try {
      const student = await updateStudent(req, req.params.id, data, getRequestContext(req));
      res.json(successResponse({ student }));
    } catch (error) {
      next(error);
    }
  },
  async archive(req, res, next) {
    try {
      const student = await archiveStudent(req, req.params.id, getRequestContext(req));
      res.json(successResponse({ student }));
    } catch (error) {
      next(error);
    }
  },
});
