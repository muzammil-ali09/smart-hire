import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const overviewQuerySchema = z.object({
  jobId: z.string().regex(objectIdRegex, 'Invalid jobId').optional(),
  dateFrom: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  dateTo: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
});
