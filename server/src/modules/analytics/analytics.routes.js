import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { ROLES } from '../../utils/constants.js';
import { overviewQuerySchema } from './analytics.validator.js';
import { getOverview } from './analytics.controller.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER));

router.get('/overview', validate({ query: overviewQuerySchema }), getOverview);

export default router;
