import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/apiResponse.js';
import {
  getUserById,
  updateMe,
  listUsers,
  getStaffOptions,
  changeUserRole,
  changeUserStatus,
} from './users.service.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await getUserById(req.user.id);
  return sendSuccess(res, { user });
});

export const patchMe = asyncHandler(async (req, res) => {
  const user = await updateMe(req.user.id, req.body);
  return sendSuccess(res, { user });
});

export const getUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await listUsers(req.validatedQuery || req.query);
  return sendPaginated(res, items, meta);
});

export const getStaffOptionsList = asyncHandler(async (req, res) => {
  const users = await getStaffOptions(req.validatedQuery || req.query);
  return sendSuccess(res, users);
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await getUserById(req.params.id);
  return sendSuccess(res, { user });
});

export const patchUserRole = asyncHandler(async (req, res) => {
  const user = await changeUserRole({
    targetUserId: req.params.id,
    newRole: req.body.role,
    req,
  });
  return sendSuccess(res, { user });
});

export const patchUserStatus = asyncHandler(async (req, res) => {
  const user = await changeStatusHandler(req);
  return sendSuccess(res, { user });
});

function changeStatusHandler(req) {
  return changeUserStatus({
    targetUserId: req.params.id,
    newStatus: req.body.status,
    req,
  });
}
