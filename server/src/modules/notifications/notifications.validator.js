import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const listNotificationsQuerySchema = z.object({
  isRead: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const notificationIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid notification ID'),
});
