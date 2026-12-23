import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { originCheck } from '../../middlewares/originCheck.js';
import {
  authLoginLimiter,
  authRegisterLimiter,
  passwordResetLimiter,
} from '../../middlewares/rateLimiters.js';
import { ROLES } from '../../utils/constants.js';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  createInvitationSchema,
  listInvitationsQuerySchema,
  invitationIdParamsSchema,
  acceptInvitationSchema,
} from './auth.validator.js';
import {
  register,
  login,
  refresh,
  logout,
  me,
  verifyEmailHandler,
  resendVerificationHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
  createInvitation,
  getInvitations,
  revokeInvitation,
  acceptInvitation,
} from './auth.controller.js';

const router = Router();

router.post('/register', authRegisterLimiter, validate({ body: registerSchema }), register);
router.post('/login', authLoginLimiter, validate({ body: loginSchema }), login);
router.post('/refresh', originCheck, refresh);
router.post('/logout', originCheck, logout);
router.get('/me', authenticate, me);

router.post('/verify-email', validate({ body: verifyEmailSchema }), verifyEmailHandler);
router.post('/resend-verification', authenticate, resendVerificationHandler);
router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate({ body: forgotPasswordSchema }),
  forgotPasswordHandler
);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate({ body: resetPasswordSchema }),
  resetPasswordHandler
);

router.post(
  '/invitations/accept',
  authRegisterLimiter,
  validate({ body: acceptInvitationSchema }),
  acceptInvitation
);

router.post(
  '/invitations',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ body: createInvitationSchema }),
  createInvitation
);
router.get(
  '/invitations',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ query: listInvitationsQuerySchema }),
  getInvitations
);
router.post(
  '/invitations/:id/revoke',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: invitationIdParamsSchema }),
  revokeInvitation
);

export default router;
