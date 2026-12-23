import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const optionalUrlSchema = z
  .union([z.string().trim().url().max(300), z.literal('')])
  .optional();

export const candidateIdParamsSchema = z.object({
  candidateId: z.string().regex(objectIdRegex, 'Invalid candidateId'),
});

export const updateCandidateProfileSchema = z
  .object({
    headline: z.string().trim().max(200).optional(),
    summary: z.string().trim().max(3000).optional(),
    phone: z.string().trim().max(30).optional(),
    location: z.string().trim().max(120).optional(),
    linkedinUrl: optionalUrlSchema,
    portfolioUrl: optionalUrlSchema,
    githubUrl: optionalUrlSchema,
    yearsOfExperience: z.number().min(0).max(60).optional(),
    skills: z.array(z.string().trim().min(1).max(80)).max(100).optional(),
    education: z
      .array(
        z.object({
          institution: z.string().trim().min(1).max(200),
          degree: z.string().trim().max(150).optional().default(''),
          fieldOfStudy: z.string().trim().max(150).optional().default(''),
          startDate: z.string().trim().max(40).optional().default(''),
          endDate: z.string().trim().max(40).optional().default(''),
          description: z.string().trim().max(1000).optional().default(''),
        })
      )
      .max(20)
      .optional(),
    experience: z
      .array(
        z.object({
          company: z.string().trim().min(1).max(200),
          title: z.string().trim().min(1).max(150),
          location: z.string().trim().max(120).optional().default(''),
          startDate: z.string().trim().max(40).optional().default(''),
          endDate: z.string().trim().max(40).optional().default(''),
          isCurrent: z.boolean().optional().default(false),
          highlights: z.array(z.string().trim().max(500)).max(20).optional().default([]),
        })
      )
      .max(30)
      .optional(),
    projects: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(150),
          description: z.string().trim().max(1500).optional().default(''),
          technologies: z.array(z.string().trim().max(60)).max(20).optional().default([]),
          url: optionalUrlSchema.default(''),
        })
      )
      .max(30)
      .optional(),
  })
  .strict();

export const cvDownloadUrlBodySchema = z
  .object({
    fileKey: z.string().trim().min(5).max(300),
  })
  .strict();
