import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import { assessmentController } from '../controllers/assessment.controller.js';
import { assessmentPolicies } from '../policies/assessment.policy.js';

export const assessmentRouter = express.Router();

assessmentRouter.use(authenticate);

assessmentRouter.get(
  '/teaching-assignments',
  authorize(assessmentPolicies.read),
  assessmentController.assignments,
);
assessmentRouter.post(
  '/teaching-assignments',
  authorize(assessmentPolicies.assignments),
  assessmentController.createAssignment,
);
assessmentRouter.get(
  '/assessment-definitions',
  authorize(assessmentPolicies.read),
  assessmentController.definitions,
);
assessmentRouter.post(
  '/assessment-definitions',
  authorize(assessmentPolicies.define),
  assessmentController.createDefinition,
);
assessmentRouter.patch(
  '/assessment-definitions/:id',
  authorize(assessmentPolicies.define),
  assessmentController.updateDefinition,
);
assessmentRouter.get('/marks', authorize(assessmentPolicies.read), assessmentController.marks);
assessmentRouter.post(
  '/marks/bulk',
  authorize(assessmentPolicies.enterMarks),
  assessmentController.bulkMarks,
);
assessmentRouter.post(
  '/marks/submit',
  authorize(assessmentPolicies.submitMarks),
  assessmentController.submitMarks,
);
assessmentRouter.post(
  '/marks/:id/correct',
  authorize(assessmentPolicies.correctMarks),
  assessmentController.correctMark,
);
