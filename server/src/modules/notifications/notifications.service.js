import { Notification } from './notification.model.js';
import { logger } from '../../services/logger.service.js';
import { AppError } from '../../utils/AppError.js';
import { parsePagination } from '../../utils/pagination.js';

export function serializeNotification(doc) {
  return {
    id: String(doc._id),
    recipientId: String(doc.recipientId),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    entityType: doc.entityType,
    entityId: doc.entityId ? String(doc.entityId) : null,
    isRead: doc.isRead,
    readAt: doc.readAt || null,
    createdAt: doc.createdAt,
  };
}

export async function createNotification({
  recipientId,
  type,
  title,
  message,
  entityType = 'system',
  entityId = null,
}) {
  if (!recipientId) return null;
  try {
    const doc = await Notification.create({
      recipientId,
      type,
      title: String(title).slice(0, 150),
      message: String(message).slice(0, 500),
      entityType,
      entityId: entityId || null,
    });
    return serializeNotification(doc);
  } catch (error) {
    logger.error({ err: error, recipientId, type }, 'Failed to create notification');
    return null;
  }
}

export async function createManyNotifications(items = []) {
  const valid = items.filter((item) => item && item.recipientId);
  if (valid.length === 0) return;
  try {
    await Notification.insertMany(
      valid.map((item) => ({
        recipientId: item.recipientId,
        type: item.type,
        title: String(item.title).slice(0, 150),
        message: String(item.message).slice(0, 500),
        entityType: item.entityType || 'system',
        entityId: item.entityId || null,
      }))
    );
  } catch (error) {
    logger.error({ err: error }, 'Failed to batch create notifications');
  }
}

export async function listNotifications(recipientId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { recipientId };
  if (typeof query.isRead === 'boolean') {
    filter.isRead = query.isRead;
  }

  const [docs, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeNotification),
    meta: { page, limit, total },
  };
}

export async function getUnreadCount(recipientId) {
  const unreadCount = await Notification.countDocuments({
    recipientId,
    isRead: false,
  });
  return { unreadCount };
}

export async function markNotificationRead(recipientId, notificationId) {
  const doc = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  ).lean();

  if (!doc) {
    throw AppError.notFound('Notification not found');
  }

  return serializeNotification(doc);
}

export async function markAllNotificationsRead(recipientId) {
  const result = await Notification.updateMany(
    { recipientId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return { updatedCount: result.modifiedCount ?? 0 };
}

export const notificationsService = {
  createNotification,
  createManyNotifications,
  listNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  serializeNotification,
};
