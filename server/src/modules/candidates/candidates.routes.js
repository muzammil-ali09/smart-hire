import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { uploadLimiter } from '../../middlewares/rateLimiters.js';
import { cvUploadMiddleware } from '../../middlewares/uploadMiddleware.js';
import { ROLES, STAFF_ROLES } from '../../utils/constants.js';
import {
  candidateIdParamsSchema,
  updateCandidateProfileSchema,
  cvDownloadUrlBodySchema,
} from './candidates.validator.js';
import {
  getMyProfile,
  patchMyProfile,
  postMyCv,
  getMyCvUrl,
  deleteMyCv,
  getCandidateProfile,
  postCvDownloadUrl,
} from './candidates.controller.js';

const router = Router();

router.use(authenticate);

// Candidate self-service routes
router.get('/me/profile', authorize(ROLES.CANDIDATE), getMyProfile);
router.patch(
  '/me/profile',
  authorize(ROLES.CANDIDATE),
  validate({ body: updateCandidateProfileSchema }),
  patchMyProfile
);
router.post(
  '/me/cv',
  authorize(ROLES.CANDIDATE),
  uploadLimiter,
  cvUploadMiddleware,
  postMyCv
);
router.get('/me/cv/download-url', authorize(ROLES.CANDIDATE), getMyCvUrl);
router.delete('/me/cv', authorize(ROLES.CANDIDATE), deleteMyCv);

// Authorized CV download URL generation (owner or authorized staff)
router.post(
  '/cv/download-url',
  validate({ body: cvDownloadUrlBodySchema }),
  postCvDownloadUrl
);

// Staff view candidate profile
router.get(
  '/:candidateId/profile',
  authorize(...STAFF_ROLES),
  validate({ params: candidateIdParamsSchema }),
  getCandidateProfile
);

export default router;
