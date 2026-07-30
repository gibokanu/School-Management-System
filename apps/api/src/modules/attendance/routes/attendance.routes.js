import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import { attendanceController } from '../controllers/attendance.controller.js';
import { attendancePolicies } from '../policies/attendance.policy.js';

export const attendanceRouter = express.Router();

attendanceRouter.use(authenticate);

attendanceRouter.get('/attendance', authorize(attendancePolicies.read), attendanceController.list);
attendanceRouter.get(
  '/attendance/summary',
  authorize(attendancePolicies.read),
  attendanceController.summary,
);
attendanceRouter.post(
  '/attendance/bulk',
  authorize(attendancePolicies.record),
  attendanceController.bulkMark,
);
attendanceRouter.post(
  '/attendance/:id/correct',
  authorize(attendancePolicies.correct),
  attendanceController.correct,
);
