import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import { resultController } from '../controllers/result.controller.js';
import { resultPolicies } from '../policies/result.policy.js';

export const resultRouter = express.Router();

resultRouter.use(authenticate);

resultRouter.get('/results', authorize(resultPolicies.read), resultController.list);
resultRouter.post('/results/process', authorize(resultPolicies.submit), resultController.process);
resultRouter.post('/results/:id/submit', authorize(resultPolicies.submit), resultController.submit);
resultRouter.post('/results/:id/review', authorize(resultPolicies.review), resultController.review);
resultRouter.post(
  '/results/:id/approve',
  authorize(resultPolicies.approve),
  resultController.approve,
);
resultRouter.post(
  '/results/:id/release',
  authorize(resultPolicies.release),
  resultController.release,
);
resultRouter.post(
  '/report-cards/:id/generate',
  authorize(resultPolicies.reportCard),
  resultController.reportCard,
);
resultRouter.post(
  '/promotions/execute',
  authorize(resultPolicies.promotion),
  resultController.promote,
);
resultRouter.get('/academic-history', authorize(resultPolicies.read), resultController.history);
resultRouter.get('/academic-analytics', authorize(resultPolicies.read), resultController.analytics);
