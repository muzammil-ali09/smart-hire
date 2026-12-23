import { z } from 'zod';
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  WORK_MODES,
} from '../../utils/constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const salaryRangeSchema = z
  .object({
    min: z.number().min(0).nullable().optional(),
    max: z.number().min(0).nullable().optional(),
    currency: z.string().trim().min(3).max(10).optional().default('USD'),
    isPublic: z.boolean().optional().default(false),
  })
  .refine(
    (data) =>
      data.min == null || data.max == null || data.max >= data.min,
    'salaryRange.max must be greater than or equal to salaryRange.min'
  );

export const jobIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid job ID'),
});

export const idOrSlugParamsSchema = z.object({
  idOrSlug: z.string().trim().min(1).max(200),
});

export const createJobSchema = z
  .object({
    title: z.string().trim().min(3).max(150),
    department: z.string().trim().min(2).max(100),
    location: z.string().trim().min(2).max(120),
    workMode: z.enum(WORK_MODES).optional().default('onsite'),
    employmentType: z.enum(EMPLOYMENT_TYPES),
    experienceLevel: z.enum(EXPERIENCE_LEVELS).optional().default('mid'),
    description: z.string().trim().min(20).max(10000),
    requirements: z.array(z.string().trim().min(1).max(500)).max(50).optional().default([]),
    skills: z.array(z.string().trim().min(1).max(80)).max(50).optional().default([]),
    salaryRange: salaryRangeSchema.optional(),
    applicationDeadline: z
      .string()
      .datetime({ offset: true })
      .or(z.string().date())
      .nullable()
      .optional(),
    openings: z.coerce.number().int().min(1).max(1000).optional().default(1),
    hiringManagerId: z.string().regex(objectIdRegex, 'Invalid hiringManagerId').nullable().optional(),
    assignedRecruiters: z
      .array(z.string().regex(objectIdRegex, 'Invalid recruiter ID'))
      .max(20)
      .optional()
      .default([]),
  })
  .strict();

export const updateJobSchema = createJobSchema.partial().strict();

export const listPublicJobsQuerySchema = z.object({
  q: z.string().trim().max(150).optional(),
  department: z.string().trim().max(100).optional(),
  location: z.string().trim().max(120).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
  sort: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const listInternalJobsQuerySchema = z.object({
  q: z.string().trim().max(150).optional(),
  status: z.enum(Object.values(JOB_STATUSES)).optional(),
  department: z.string().trim().max(100).optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  ownerOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sort: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
