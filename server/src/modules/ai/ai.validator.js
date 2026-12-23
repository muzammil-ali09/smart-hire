import { z } from 'zod';
import { ParsedResumeSchema } from './ai.schemas.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const parseResumeBodySchema = z
  .object({
    cvFileKey: z.string().trim().min(5).max(300),
    candidateProfileId: z.string().regex(objectIdRegex, 'Invalid candidateProfileId').optional(),
    applicationId: z.string().regex(objectIdRegex, 'Invalid applicationId').optional(),
  })
  .strict();

export const confirmResumeBodySchema = z
  .object({
    candidateProfileId: z.string().regex(objectIdRegex, 'Invalid candidateProfileId').optional(),
    applicationId: z.string().regex(objectIdRegex, 'Invalid applicationId').optional(),
    parsedResume: ParsedResumeSchema,
  })
  .strict();

export const jobMatchBodySchema = z
  .object({
    applicationId: z.string().regex(objectIdRegex, 'Invalid applicationId').optional(),
    jobId: z.string().regex(objectIdRegex, 'Invalid jobId').optional(),
    candidateProfileId: z.string().regex(objectIdRegex, 'Invalid candidateProfileId').optional(),
  })
  .strict()
  .refine(
    (data) => Boolean(data.applicationId || (data.jobId && data.candidateProfileId)),
    'Provide either applicationId or both jobId and candidateProfileId.'
  );
