import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const listAuditLogsQuerySchema = z.object({
  action: z.string().trim().max(100).optional(),
  actorId: z.string().regex(objectIdRegex, 'Invalid actorId').optional(),
  resourceType: z
    .enum(['user', 'invitation', 'job', 'candidate', 'application', 'interview', 'cv', 'ai'])
    .optional(),
  resourceId: z.string().trim().max(100).optional(),
  dateFrom: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  dateTo: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
