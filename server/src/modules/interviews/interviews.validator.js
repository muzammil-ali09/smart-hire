import { z } from 'zod';
import {
  FEEDBACK_RECOMMENDATIONS,
  INTERVIEW_STATUSES,
  INTERVIEW_TYPES,
  isValidTimezone,
} from '../../utils/constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const MAX_INTERVIEW_DURATION_MS = 8 * 60 * 60 * 1000;

function validateScheduleWindow(data, ctx) {
  const start = new Date(data.scheduledStartUtc);
  const end = new Date(data.scheduledEndUtc);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Valid UTC ISO timestamps are required for start and end times.',
      path: ['scheduledStartUtc'],
    });
    return;
  }
  if (end.getTime() <= start.getTime()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'scheduledEndUtc must be after scheduledStartUtc.',
      path: ['scheduledEndUtc'],
    });
  }
  if (end.getTime() - start.getTime() > MAX_INTERVIEW_DURATION_MS) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Interview duration cannot exceed 8 hours.',
      path: ['scheduledEndUtc'],
    });
  }
}

export const interviewIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid interview ID'),
});

export const scheduleInterviewSchema = z
  .object({
    applicationId: z.string().regex(objectIdRegex, 'Invalid applicationId'),
    round: z.coerce.number().int().min(1).max(20),
    title: z.string().trim().min(2).max(150),
    interviewType: z.enum(INTERVIEW_TYPES),
    scheduledStartUtc: z.string().datetime({ offset: true }),
    scheduledEndUtc: z.string().datetime({ offset: true }),
    timezone: z
      .string()
      .trim()
      .refine((tz) => isValidTimezone(tz), 'Invalid IANA timezone identifier'),
    meetingLinkOrLocation: z.string().trim().max(500).optional().default(''),
    notes: z.string().trim().max(2000).optional().default(''),
    interviewerIds: z
      .array(z.string().regex(objectIdRegex, 'Invalid interviewer ID'))
      .min(1, 'At least one interviewer is required')
      .max(10),
  })
  .strict()
  .superRefine(validateScheduleWindow);

export const rescheduleInterviewSchema = z
  .object({
    scheduledStartUtc: z.string().datetime({ offset: true }),
    scheduledEndUtc: z.string().datetime({ offset: true }),
    timezone: z
      .string()
      .trim()
      .refine((tz) => isValidTimezone(tz), 'Invalid IANA timezone identifier'),
    meetingLinkOrLocation: z.string().trim().max(500).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict()
  .superRefine(validateScheduleWindow);

export const cancelInterviewSchema = z
  .object({
    reason: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const submitFeedbackSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    recommendation: z.enum(FEEDBACK_RECOMMENDATIONS),
    strengths: z.string().trim().max(2000).optional().default(''),
    concerns: z.string().trim().max(2000).optional().default(''),
    technicalScore: z.number().int().min(1).max(5).nullable().optional(),
    communicationScore: z.number().int().min(1).max(5).nullable().optional(),
  })
  .strict();

export const listMyInterviewsQuerySchema = z.object({
  status: z.enum(Object.values(INTERVIEW_STATUSES)).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const listStaffInterviewsQuerySchema = z.object({
  applicationId: z.string().regex(objectIdRegex, 'Invalid applicationId').optional(),
  jobId: z.string().regex(objectIdRegex, 'Invalid jobId').optional(),
  interviewerId: z.string().regex(objectIdRegex, 'Invalid interviewerId').optional(),
  status: z.enum(Object.values(INTERVIEW_STATUSES)).optional(),
  dateFrom: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  dateTo: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
