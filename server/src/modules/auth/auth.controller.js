import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/apiResponse.js';
import {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
} from '../../config/cookies.js';
import { getUserById } from '../users/users.service.js';
import {
  registerCandidate,
  loginUser,
  refreshSession,
  logoutSession,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  createStaffInvitation,
  listStaffInvitations,
  revokeStaffInvitation,
  acceptStaffInvitation,
} from './auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, rawRefreshToken } = await registerCandidate({
    payload: req.body,
    req,
  });
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());
  return sendSuccess(res, { user, accessToken }, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, rawRefreshToken } = await loginUser({
    payload: req.body,
    req,
  });
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());
  return sendSuccess(res, { user, accessToken });
});

export const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  try {
    const { user, accessToken, rawRefreshToken } = await refreshSession({
      rawRefreshToken: incomingToken,
      req,
    });
    res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());
    return sendSuccess(res, { accessToken, user });
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await logoutSession({ rawRefreshToken: incomingToken });
  res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
  return sendSuccess(res, { message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  const user = await getUserById(req.user.id);
  return sendSuccess(res, { user });
});

export const verifyEmailHandler = asyncHandler(async (req, res) => {
  const data = await verifyEmail({ token: req.body.token });
  return sendSuccess(res, data);
});

export const resendVerificationHandler = asyncHandler(async (req, res) => {
  const data = await resendVerificationEmail(req.user.id);
  return sendSuccess(res, data);
});

export const forgotPasswordHandler = asyncHandler(async (req, res) => {
  const data = await forgotPassword({ email: req.body.email });
  return sendSuccess(res, data);
});

export const resetPasswordHandler = asyncHandler(async (req, res) => {
  const data = await resetPassword({
    token: req.body.token,
    newPassword: req.body.newPassword,
    req,
  });
  return sendSuccess(res, data);
});

export const createInvitation = asyncHandler(async (req, res) => {
  const data = await createStaffInvitation({ payload: req.body, req });
  return sendSuccess(res, data, 201);
});

export const getInvitations = asyncHandler(async (req, res) => {
  const { items, meta } = await listStaffInvitations(req.validatedQuery || req.query);
  return sendPaginated(res, items, meta);
});

export const revokeInvitation = asyncHandler(async (req, res) => {
  const data = await revokeStaffInvitation({ invitationId: req.params.id, req });
  return sendSuccess(res, data);
});

export const acceptInvitation = asyncHandler(async (req, res) => {
  const { user, accessToken, rawRefreshToken } = await acceptStaffInvitation({
    payload: req.body,
    req,
  });
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());
  return sendSuccess(res, { user, accessToken }, 201);
});
