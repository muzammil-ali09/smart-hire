import { z } from 'zod';
import { STAFF_ROLES, isValidTimezone } from '../../utils/constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password cannot exceed 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

const timezoneSchema = z
  .string()
  .trim()
  .refine((tz) => isValidTimezone(tz), 'Invalid IANA timezone identifier')
  .optional()
  .default('UTC');

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: z.string().trim().toLowerCase().email().max(254),
    password: passwordSchema,
    timezone: timezoneSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

export const verifyEmailSchema = z
  .object({
    token: z.string().trim().min(10).max(512),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(10).max(512),
    newPassword: passwordSchema,
  })
  .strict();

export const createInvitationSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    role: z.enum(STAFF_ROLES),
    department: z.string().trim().max(100).optional().default(''),
  })
  .strict();

export const listInvitationsQuerySchema = z.object({
  status: z.enum(['pending', 'accepted', 'revoked', 'expired']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const invitationIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid invitation ID'),
});

export const acceptInvitationSchema = z
  .object({
    token: z.string().trim().min(10).max(512),
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    password: passwordSchema,
    timezone: timezoneSchema,
  })
  .strict();
