import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/apiResponse.js';
import {
  listNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from './notifications.service.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const { items, meta } = await listNotifications(
    req.user.id,
    req.validatedQuery || req.query
  );
  return sendPaginated(res, items, meta);
});

export const getMyUnreadCount = asyncHandler(async (req, res) => {
  const data = await getUnreadCount(req.user.id);
  return sendSuccess(res, data);
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead(req.user.id, req.params.id);
  return sendSuccess(res, { notification });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const data = await markAllNotificationsRead(req.user.id);
  return sendSuccess(res, data);
});
