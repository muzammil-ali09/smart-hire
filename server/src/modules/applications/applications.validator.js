import { z } from 'zod';
import { ALL_STAGES } from '../../utils/constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const applicationIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid application ID'),
});

export const applyJobSchema = z
  .object({
    jobId: z.string().regex(objectIdRegex, 'Invalid jobId'),
    coverLetter: z.string().trim().max(5000).optional().default(''),
  })
  .strict();

export const withdrawApplicationSchema = z
  .object({
    reason: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const listMyApplicationsQuerySchema = z.object({
  stage: z.enum(ALL_STAGES).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const listStaffApplicationsQuerySchema = z.object({
  jobId: z.string().regex(objectIdRegex, 'Invalid jobId').optional(),
  stage: z.enum(ALL_STAGES).optional(),
  assignedRecruiterId: z
    .string()
    .regex(objectIdRegex, 'Invalid assignedRecruiterId')
    .optional(),
  dateFrom: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  dateTo: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  q: z.string().trim().max(120).optional(),
  includeWithdrawn: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sort: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const transitionStageSchema = z
  .object({
    newStage: z.enum(ALL_STAGES),
    notes: z.string().trim().max(2000).optional().default(''),
    override: z.boolean().optional().default(false),
  })
  .strict();

export const assignRecruiterSchema = z
  .object({
    recruiterId: z.string().regex(objectIdRegex, 'Invalid recruiterId'),
  })
  .strict();
