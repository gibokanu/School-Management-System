import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse, validationErrorResponse } from '../../../utils/responses.js';
import {
  attendanceListSchema,
  bulkAttendanceSchema,
  correctionSchema,
  summarySchema,
} from '../validation/attendance.schema.js';
import {
  attendanceSummary,
  bulkMarkAttendance,
  correctAttendance,
  listAttendance,
} from '../services/attendance.service.js';

function parse(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json(validationErrorResponse(parsed.error));
    return null;
  }
  return parsed.data;
}

export const attendanceController = Object.freeze({
  async list(req, res, next) {
    const filters = parse(attendanceListSchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse({ attendanceRecords: await listAttendance(req, filters) }));
    } catch (error) {
      next(error);
    }
  },
  async bulkMark(req, res, next) {
    const data = parse(bulkAttendanceSchema, req.body, res);
    if (!data) return;
    try {
      const attendanceRecords = await bulkMarkAttendance(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ attendanceRecords }));
    } catch (error) {
      next(error);
    }
  },
  async correct(req, res, next) {
    const data = parse(correctionSchema, req.body, res);
    if (!data) return;
    try {
      const attendanceRecord = await correctAttendance(
        req,
        req.params.id,
        data,
        getRequestContext(req),
      );
      res.json(successResponse({ attendanceRecord }));
    } catch (error) {
      next(error);
    }
  },
  async summary(req, res, next) {
    const filters = parse(summarySchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse(await attendanceSummary(req, filters)));
    } catch (error) {
      next(error);
    }
  },
});
