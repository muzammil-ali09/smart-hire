import { z } from 'zod';

const nullableString = (max = 300) => z.string().trim().max(max).nullable();

export const ParsedResumeSchema = z
  .object({
    contact: z
      .object({
        fullName: nullableString(150),
        email: nullableString(254),
        phone: nullableString(40),
        location: nullableString(150),
        linkedinUrl: nullableString(300),
        githubUrl: nullableString(300),
        portfolioUrl: nullableString(300),
      })
      .strict(),
    summary: nullableString(3000),
    skills: z.array(z.string().trim().min(1).max(80)).max(100),
    education: z
      .array(
        z
          .object({
            institution: z.string().trim().min(1).max(200),
            degree: nullableString(150),
            fieldOfStudy: nullableString(150),
            startDate: nullableString(40),
            endDate: nullableString(40),
          })
          .strict()
      )
      .max(20),
    experience: z
      .array(
        z
          .object({
            company: z.string().trim().min(1).max(200),
            title: z.string().trim().min(1).max(150),
            startDate: nullableString(40),
            endDate: nullableString(40),
            highlights: z.array(z.string().trim().max(500)).max(20),
          })
          .strict()
      )
      .max(30),
    projects: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(150),
            description: nullableString(1500),
            technologies: z.array(z.string().trim().max(60)).max(20),
            url: nullableString(300),
          })
          .strict()
      )
      .max(30),
  })
  .strict();

export const JobMatchSchema = z
  .object({
    advisoryScore: z.number().min(0).max(100),
    label: z.enum(['Strong Fit', 'Moderate Fit', 'Partial Fit', 'Low Fit']),
    matchedCriteria: z.array(z.string().trim().max(300)).max(25),
    skillGaps: z.array(z.string().trim().max(300)).max(25),
    evidenceSnippets: z
      .array(
        z
          .object({
            requirement: z.string().trim().max(300),
            evidence: z.string().trim().max(500),
          })
          .strict()
      )
      .max(15),
    explanation: z.string().trim().max(2000),
    isAdvisoryOnly: z.boolean().optional().default(true),
  })
  .strict();

export const GEMINI_PARSED_RESUME_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['contact', 'summary', 'skills', 'education', 'experience', 'projects'],
  properties: {
    contact: {
      type: 'OBJECT',
      required: [
        'fullName',
        'email',
        'phone',
        'location',
        'linkedinUrl',
        'githubUrl',
        'portfolioUrl',
      ],
      properties: {
        fullName: { type: 'STRING', nullable: true },
        email: { type: 'STRING', nullable: true },
        phone: { type: 'STRING', nullable: true },
        location: { type: 'STRING', nullable: true },
        linkedinUrl: { type: 'STRING', nullable: true },
        githubUrl: { type: 'STRING', nullable: true },
        portfolioUrl: { type: 'STRING', nullable: true },
      },
    },
    summary: { type: 'STRING', nullable: true },
    skills: { type: 'ARRAY', items: { type: 'STRING' } },
    education: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['institution', 'degree', 'fieldOfStudy', 'startDate', 'endDate'],
        properties: {
          institution: { type: 'STRING' },
          degree: { type: 'STRING', nullable: true },
          fieldOfStudy: { type: 'STRING', nullable: true },
          startDate: { type: 'STRING', nullable: true },
          endDate: { type: 'STRING', nullable: true },
        },
      },
    },
    experience: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['company', 'title', 'startDate', 'endDate', 'highlights'],
        properties: {
          company: { type: 'STRING' },
          title: { type: 'STRING' },
          startDate: { type: 'STRING', nullable: true },
          endDate: { type: 'STRING', nullable: true },
          highlights: { type: 'ARRAY', items: { type: 'STRING' } },
        },
      },
    },
    projects: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['name', 'description', 'technologies', 'url'],
        properties: {
          name: { type: 'STRING' },
          description: { type: 'STRING', nullable: true },
          technologies: { type: 'ARRAY', items: { type: 'STRING' } },
          url: { type: 'STRING', nullable: true },
        },
      },
    },
  },
};

export const GEMINI_JOB_MATCH_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'advisoryScore',
    'label',
    'matchedCriteria',
    'skillGaps',
    'evidenceSnippets',
    'explanation',
    'isAdvisoryOnly',
  ],
  properties: {
    advisoryScore: { type: 'NUMBER' },
    label: {
      type: 'STRING',
      enum: ['Strong Fit', 'Moderate Fit', 'Partial Fit', 'Low Fit'],
    },
    matchedCriteria: { type: 'ARRAY', items: { type: 'STRING' } },
    skillGaps: { type: 'ARRAY', items: { type: 'STRING' } },
    evidenceSnippets: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['requirement', 'evidence'],
        properties: {
          requirement: { type: 'STRING' },
          evidence: { type: 'STRING' },
        },
      },
    },
    explanation: { type: 'STRING' },
    isAdvisoryOnly: { type: 'BOOLEAN' },
  },
};
