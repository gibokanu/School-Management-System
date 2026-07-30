import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import {
  academicYearController,
  assessmentConfigurationController,
  classLevelController,
  gradingScaleController,
  streamController,
  subjectController,
  termController,
} from '../controllers/academic.controller.js';
import { academicPolicies } from '../policies/academic.policy.js';

export const academicRouter = express.Router();

academicRouter.use(authenticate);

academicRouter.get('/academic-years', academicYearController.list);
academicRouter.post(
  '/academic-years',
  authorize(academicPolicies.academicYears.create),
  academicYearController.create,
);
academicRouter.get('/academic-years/:id', academicYearController.get);
academicRouter.patch(
  '/academic-years/:id',
  authorize(academicPolicies.academicYears.update),
  academicYearController.update,
);
academicRouter.post(
  '/academic-years/:id/activate',
  authorize(academicPolicies.academicYears.activate),
  academicYearController.activate,
);
academicRouter.post(
  '/academic-years/:id/close',
  authorize(academicPolicies.academicYears.activate),
  academicYearController.close,
);
academicRouter.post(
  '/academic-years/:id/archive',
  authorize(academicPolicies.academicYears.update),
  academicYearController.archive,
);

academicRouter.get('/terms', termController.list);
academicRouter.post('/terms', authorize(academicPolicies.terms.create), termController.create);
academicRouter.get('/terms/:id', termController.get);
academicRouter.patch('/terms/:id', authorize(academicPolicies.terms.update), termController.update);
academicRouter.post(
  '/terms/:id/activate',
  authorize(academicPolicies.terms.activate),
  termController.activate,
);
academicRouter.post(
  '/terms/:id/close',
  authorize(academicPolicies.terms.activate),
  termController.close,
);
academicRouter.post(
  '/terms/:id/archive',
  authorize(academicPolicies.terms.update),
  termController.archive,
);

academicRouter.get('/class-levels', classLevelController.list);
academicRouter.post(
  '/class-levels',
  authorize(academicPolicies.classLevels.create),
  classLevelController.create,
);
academicRouter.patch(
  '/class-levels/:id',
  authorize(academicPolicies.classLevels.update),
  classLevelController.update,
);
academicRouter.post(
  '/class-levels/:id/archive',
  authorize(academicPolicies.classLevels.update),
  classLevelController.archive,
);

academicRouter.get('/streams', streamController.list);
academicRouter.post(
  '/streams',
  authorize(academicPolicies.streams.create),
  streamController.create,
);
academicRouter.patch(
  '/streams/:id',
  authorize(academicPolicies.streams.update),
  streamController.update,
);
academicRouter.post(
  '/streams/:id/archive',
  authorize(academicPolicies.streams.update),
  streamController.archive,
);

academicRouter.get('/subjects', subjectController.list);
academicRouter.post(
  '/subjects',
  authorize(academicPolicies.subjects.create),
  subjectController.create,
);
academicRouter.get('/subjects/:id', subjectController.get);
academicRouter.patch(
  '/subjects/:id',
  authorize(academicPolicies.subjects.update),
  subjectController.update,
);
academicRouter.post(
  '/subjects/:id/archive',
  authorize(academicPolicies.subjects.update),
  subjectController.archive,
);

academicRouter.get('/grading-scales', gradingScaleController.list);
academicRouter.post(
  '/grading-scales',
  authorize(academicPolicies.gradingScales.manage),
  gradingScaleController.create,
);
academicRouter.get('/grading-scales/:id', gradingScaleController.get);
academicRouter.patch(
  '/grading-scales/:id',
  authorize(academicPolicies.gradingScales.manage),
  gradingScaleController.update,
);
academicRouter.post(
  '/grading-scales/:id/activate',
  authorize(academicPolicies.gradingScales.manage),
  gradingScaleController.activate,
);
academicRouter.post(
  '/grading-scales/:id/archive',
  authorize(academicPolicies.gradingScales.manage),
  gradingScaleController.archive,
);

academicRouter.get('/assessment-configurations', assessmentConfigurationController.list);
academicRouter.post(
  '/assessment-configurations',
  authorize(academicPolicies.assessmentConfigurations.manage),
  assessmentConfigurationController.create,
);
academicRouter.patch(
  '/assessment-configurations/:id',
  authorize(academicPolicies.assessmentConfigurations.manage),
  assessmentConfigurationController.update,
);
academicRouter.post(
  '/assessment-configurations/:id/activate',
  authorize(academicPolicies.assessmentConfigurations.manage),
  assessmentConfigurationController.activate,
);
academicRouter.post(
  '/assessment-configurations/:id/archive',
  authorize(academicPolicies.assessmentConfigurations.manage),
  assessmentConfigurationController.archive,
);
