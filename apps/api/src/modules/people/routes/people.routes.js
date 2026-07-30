import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import { guardianController, studentController } from '../controllers/people.controller.js';
import { peoplePolicies } from '../policies/people.policy.js';

export const peopleRouter = express.Router();

peopleRouter.use(authenticate);

peopleRouter.get('/guardians', authorize(peoplePolicies.guardians.read), guardianController.list);
peopleRouter.post(
  '/guardians',
  authorize(peoplePolicies.guardians.create),
  guardianController.create,
);
peopleRouter.patch(
  '/guardians/:id',
  authorize(peoplePolicies.guardians.update),
  guardianController.update,
);

peopleRouter.get('/students', authorize(peoplePolicies.students.read), studentController.list);
peopleRouter.post(
  '/students/admissions',
  authorize(peoplePolicies.students.create),
  studentController.admit,
);
peopleRouter.get('/students/:id', authorize(peoplePolicies.students.read), studentController.get);
peopleRouter.patch(
  '/students/:id',
  authorize(peoplePolicies.students.update),
  studentController.update,
);
peopleRouter.post(
  '/students/:id/archive',
  authorize(peoplePolicies.students.archive),
  studentController.archive,
);
