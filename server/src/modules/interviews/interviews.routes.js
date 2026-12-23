import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { ROLES, STAFF_ROLES } from '../../utils/constants.js';
import {
  interviewIdParamsSchema,
  scheduleInterviewSchema,
  rescheduleInterviewSchema,
  cancelInterviewSchema,
  submitFeedbackSchema,
  listMyInterviewsQuerySchema,
  listStaffInterviewsQuerySchema,
} from './interviews.validator.js';
import {
  getMyInterviews,
  getInterviews,
  getInterview,
  postInterview,
  patchRescheduleInterview,
  postCancelInterview,
  postCompleteInterview,
  postFeedback,
} from './interviews.controller.js';

const router = Router();

router.use(authenticate);

// Candidate routes
router.get(
  '/me',
  authorize(ROLES.CANDIDATE),
  validate({ query: listMyInterviewsQuerySchema }),
  getMyInterviews
);

// Staff routes
router.get(
  '/',
  authorize(...STAFF_ROLES),
  validate({ query: listStaffInterviewsQuerySchema }),
  getInterviews
);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ body: scheduleInterviewSchema }),
  postInterview
);

router.get(
  '/:id',
  validate({ params: interviewIdParamsSchema }),
  getInterview
);

router.patch(
  '/:id/reschedule',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ params: interviewIdParamsSchema, body: rescheduleInterviewSchema }),
  patchRescheduleInterview
);

router.post(
  '/:id/cancel',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ params: interviewIdParamsSchema, body: cancelInterviewSchema }),
  postCancelInterview
);

router.post(
  '/:id/complete',
  authorize(...STAFF_ROLES),
  validate({ params: interviewIdParamsSchema }),
  postCompleteInterview
);

router.post(
  '/:id/feedback',
  authorize(...STAFF_ROLES),
  validate({ params: interviewIdParamsSchema, body: submitFeedbackSchema }),
  postFeedback
);

export default router;
