import { z } from 'zod';
import { ALL_ROLES, USER_STATUSES, isValidTimezone } from '../../utils/constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const userIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid user ID'),
});

export const updateMeSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().max(30).optional(),
    timezone: z
      .string()
      .trim()
      .refine((tz) => isValidTimezone(tz), 'Invalid IANA timezone identifier')
      .optional(),
    jobTitle: z.string().trim().max(100).optional(),
    department: z.string().trim().max(100).optional(),
  })
  .strict();

export const listUsersQuerySchema = z.object({
  role: z.enum(ALL_ROLES).optional(),
  status: z.enum(Object.values(USER_STATUSES)).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const staffOptionsQuerySchema = z.object({
  role: z.enum(['admin', 'hr_manager', 'recruiter', 'hiring_manager']).optional(),
});

export const changeRoleSchema = z
  .object({
    role: z.enum(ALL_ROLES),
  })
  .strict();

export const changeStatusSchema = z
  .object({
    status: z.enum(Object.values(USER_STATUSES)),
  })
  .strict();
