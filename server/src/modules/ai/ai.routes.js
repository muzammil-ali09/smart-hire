import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { aiLimiter } from '../../middlewares/rateLimiters.js';
import { ROLES, STAFF_ROLES } from '../../utils/constants.js';
import {
  parseResumeBodySchema,
  confirmResumeBodySchema,
  jobMatchBodySchema,
} from './ai.validator.js';
import {
  postParseResume,
  postConfirmResume,
  postJobMatch,
} from './ai.controller.js';

const router = Router();

router.use(authenticate, aiLimiter);

router.post(
  '/resume/parse',
  authorize(ROLES.CANDIDATE, ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ body: parseResumeBodySchema }),
  postParseResume
);

router.post(
  '/resume/confirm',
  authorize(ROLES.CANDIDATE, ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ body: confirmResumeBodySchema }),
  postConfirmResume
);

router.post(
  '/match',
  authorize(...STAFF_ROLES),
  validate({ body: jobMatchBodySchema }),
  postJobMatch
);

export default router;
