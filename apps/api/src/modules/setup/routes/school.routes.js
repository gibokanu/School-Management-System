import express from 'express';

import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';
import { getSchool, patchSchool } from '../controllers/school.controller.js';
import { schoolPolicy } from '../policies/school.policy.js';

export const schoolRouter = express.Router();

schoolRouter.use(authenticate);
schoolRouter.get('/', authorize(schoolPolicy.read), getSchool);
schoolRouter.patch('/', authorize(schoolPolicy.update), patchSchool);
