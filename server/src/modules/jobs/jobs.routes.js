import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { ROLES, STAFF_ROLES } from '../../utils/constants.js';
import {
  jobIdParamsSchema,
  idOrSlugParamsSchema,
  createJobSchema,
  updateJobSchema,
  listPublicJobsQuerySchema,
  listInternalJobsQuerySchema,
} from './jobs.validator.js';
import {
  getPublicJobs,
  getPublicJob,
  getJobs,
  getJob,
  postJob,
  patchJob,
  postPublishJob,
  postCloseJob,
  postArchiveJob,
  removeJob,
} from './jobs.controller.js';

const router = Router();

// Public job board
router.get('/public', validate({ query: listPublicJobsQuerySchema }), getPublicJobs);
router.get('/public/:idOrSlug', validate({ params: idOrSlugParamsSchema }), getPublicJob);

// Internal staff routes
router.use(authenticate);

router.get(
  '/',
  authorize(...STAFF_ROLES),
  validate({ query: listInternalJobsQuerySchema }),
  getJobs
);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ body: createJobSchema }),
  postJob
);

router.get(
  '/:id',
  authorize(...STAFF_ROLES),
  validate({ params: jobIdParamsSchema }),
  getJob
);

router.patch(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ params: jobIdParamsSchema, body: updateJobSchema }),
  patchJob
);

router.post(
  '/:id/publish',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ params: jobIdParamsSchema }),
  postPublishJob
);

router.post(
  '/:id/close',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ params: jobIdParamsSchema }),
  postCloseJob
);

router.post(
  '/:id/archive',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER),
  validate({ params: jobIdParamsSchema }),
  postArchiveJob
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER),
  validate({ params: jobIdParamsSchema }),
  removeJob
);

export default router;
