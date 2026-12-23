import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { ROLES, STAFF_ROLES } from '../../utils/constants.js';
import {
  applicationIdParamsSchema,
  applyJobSchema,
  withdrawApplicationSchema,
  listMyApplicationsQuerySchema,
  listStaffApplicationsQuerySchema,
  transitionStageSchema,
  assignRecruiterSchema,
} from './applications.validator.js';
import {
  postApplication,
  getMyApplications,
  getMyApplication,
  postWithdrawApplication,
  getApplications,
  getApplication,
  patchApplicationStage,
  patchAssignRecruiter,
} from './applications.controller.js';

const router = Router();

router.use(authenticate);

// Candidate routes
router.post(
  '/',
  authorize(ROLES.CANDIDATE),
  validate({ body: applyJobSchema }),
  postApplication
);
router.get(
  '/me',
  authorize(ROLES.CANDIDATE),
  validate({ query: listMyApplicationsQuerySchema }),
  getMyApplications
);
router.get(
  '/me/:id',
  authorize(ROLES.CANDIDATE),
  validate({ params: applicationIdParamsSchema }),
  getMyApplication
);
router.post(
  '/:id/withdraw',
  authorize(ROLES.CANDIDATE),
  validate({ params: applicationIdParamsSchema, body: withdrawApplicationSchema }),
  postWithdrawApplication
);

// Staff routes
router.get(
  '/',
  authorize(...STAFF_ROLES),
  validate({ query: listStaffApplicationsQuerySchema }),
  getApplications
);
router.get(
  '/:id',
  authorize(...STAFF_ROLES),
  validate({ params: applicationIdParamsSchema }),
  getApplication
);
router.patch(
  '/:id/stage',
  authorize(...STAFF_ROLES),
  validate({ params: applicationIdParamsSchema, body: transitionStageSchema }),
  patchApplicationStage
);
router.patch(
  '/:id/assign-recruiter',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER),
  validate({ params: applicationIdParamsSchema, body: assignRecruiterSchema }),
  patchAssignRecruiter
);

export default router;
