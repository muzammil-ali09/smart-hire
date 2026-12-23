import mammoth from 'mammoth';
import { env } from '../../config/env.js';
import { getGeminiClient, getGeminiModelName } from '../../config/gemini.js';
import { getObjectBuffer } from '../../services/storage.service.js';
import { logger } from '../../services/logger.service.js';
import { authorizeCvAccess } from '../candidates/candidates.service.js';
import { CandidateProfile } from '../candidates/candidateProfile.model.js';
import { Application } from '../applications/application.model.js';
import { Job } from '../jobs/job.model.js';
import { userCanAccessJob } from '../jobs/jobs.service.js';
import { userCanAccessApplication } from '../applications/applications.service.js';
import { auditService } from '../audit/audit.service.js';
import { AiUsageLog } from './aiUsageLog.model.js';
import {
  RESUME_PARSE_SYSTEM_INSTRUCTION,
  JOB_MATCH_SYSTEM_INSTRUCTION,
  buildResumeTextPrompt,
  buildResumePdfPrompt,
  buildJobMatchPrompt,
} from './ai.prompts.js';
import {
  ParsedResumeSchema,
  JobMatchSchema,
  GEMINI_PARSED_RESUME_RESPONSE_SCHEMA,
  GEMINI_JOB_MATCH_RESPONSE_SCHEMA,
} from './ai.schemas.js';
import { AppError } from '../../utils/AppError.js';
import {
  AI_ADVISORY_DISCLAIMER,
  ERROR_CODES,
  ROLES,
} from '../../utils/constants.js';

const RETRY_DELAYS_MS = [500, 1500];

function isTransientError(error) {
  const status = error?.status ?? error?.statusCode ?? error?.code;
  if (status === 429 || status === 503 || status === 502 || status === 500) {
    return true;
  }
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('rate limit') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  );
}

function isQuotaError(error) {
  const status = error?.status ?? error?.statusCode;
  if (status === 429) return true;
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit')
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function logAiUsage({
  user,
  operation,
  model,
  resourceType,
  resourceId = null,
  status,
  latencyMs,
  inputTokens = null,
  outputTokens = null,
  errorCode = null,
}) {
  try {
    await AiUsageLog.create({
      userId: user.id,
      userRole: user.role,
      operation,
      model,
      resourceType,
      resourceId: resourceId ? String(resourceId) : null,
      status,
      latencyMs,
      inputTokens,
      outputTokens,
      errorCode,
    });
  } catch (err) {
    logger.error({ err, operation }, 'Failed to persist AI usage log');
  }
}

async function invokeGeminiStructured({
  systemInstruction,
  contents,
  responseSchema,
  timeoutMs = env.AI_TIMEOUT_MS,
}) {
  const client = getGeminiClient();
  const model = getGeminiModelName();

  if (!client) {
    throw new AppError(
      'AI service is currently unavailable (provider not configured). Manual workflows remain available.',
      { statusCode: 503, code: ERROR_CODES.AI_QUOTA_EXCEEDED }
    );
  }

  let lastError = null;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.1,
          abortSignal: controller.signal,
        },
      });
      clearTimeout(timer);

      const rawText =
        typeof response?.text === 'string'
          ? response.text
          : response?.candidates?.[0]?.content?.parts?.[0]?.text || '';

      const usage = response?.usageMetadata || {};
      return {
        model,
        rawText,
        inputTokens: usage.promptTokenCount ?? null,
        outputTokens: usage.candidatesTokenCount ?? null,
      };
    } catch (error) {
      clearTimeout(timer);
      lastError = error;

      if (error?.name === 'AbortError' || String(error?.message).includes('aborted')) {
        throw new AppError(
          'AI processing timed out. Please try again or continue manually.',
          { statusCode: 504, code: ERROR_CODES.AI_TIMEOUT }
        );
      }

      const canRetry = attempt < RETRY_DELAYS_MS.length && isTransientError(error);
      if (!canRetry) break;

      const jitter = Math.floor(Math.random() * 200);
      await sleep(RETRY_DELAYS_MS[attempt] + jitter);
    }
  }

  if (isQuotaError(lastError)) {
    throw new AppError(
      'AI quota or rate limit reached. Manual recruitment workflows remain unaffected.',
      { statusCode: 503, code: ERROR_CODES.AI_QUOTA_EXCEEDED }
    );
  }

  throw new AppError(
    'AI provider encountered an error. Please try again later or proceed manually.',
    { statusCode: 502, code: ERROR_CODES.AI_PROVIDER_ERROR }
  );
}

export function stripCandidatePiiForMatch({ profile, parsedResume }) {
  const source = parsedResume || {};
  return {
    headline: profile?.headline || null,
    summary: source.summary || profile?.summary || null,
    yearsOfExperience: profile?.yearsOfExperience ?? null,
    skills:
      Array.isArray(source.skills) && source.skills.length > 0
        ? source.skills
        : profile?.skills || [],
    education: (source.education || profile?.education || []).map((e) => ({
      institution: e.institution || null,
      degree: e.degree || null,
      fieldOfStudy: e.fieldOfStudy || null,
      startDate: e.startDate || null,
      endDate: e.endDate || null,
    })),
    experience: (source.experience || profile?.experience || []).map((ex) => ({
      title: ex.title || null,
      company: ex.company || null,
      startDate: ex.startDate || null,
      endDate: ex.endDate || null,
      highlights: ex.highlights || [],
    })),
    projects: (source.projects || profile?.projects || []).map((p) => ({
      name: p.name || null,
      description: p.description || null,
      technologies: p.technologies || [],
    })),
  };
}

export async function parseResume({ payload, req }) {
  const startedAt = Date.now();
  const model = getGeminiModelName();
  const warnings = [];

  const access = await authorizeCvAccess({
    user: req.user,
    fileKey: payload.cvFileKey,
  });

  if (access.exists === false) {
    throw AppError.notFound('CV file not found');
  }
  if (!access.authorized) {
    throw AppError.forbidden('You do not have permission to parse this CV.');
  }

  let fileData;
  try {
    fileData = await getObjectBuffer(payload.cvFileKey);
  } catch (err) {
    logger.error({ err, fileKey: payload.cvFileKey }, 'Failed to read CV from storage for parsing');
    throw AppError.internal('Could not retrieve CV from private storage.');
  }

  const mimeType = access.mimeType || fileData.contentType;
  let contents;

  if (mimeType === 'application/pdf') {
    contents = [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: fileData.buffer.toString('base64'),
            },
          },
          { text: buildResumePdfPrompt() },
        ],
      },
    ];
  } else if (
    mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    try {
      const extracted = await mammoth.extractRawText({ buffer: fileData.buffer });
      if (!extracted.value || extracted.value.trim().length === 0) {
        warnings.push('Document contained very little extractable text.');
      }
      contents = buildResumeTextPrompt(extracted.value || '');
    } catch {
      throw AppError.badRequest(
        'Could not extract text from the uploaded Word document. Please upload a PDF or valid DOCX.',
        ERROR_CODES.INVALID_FILE
      );
    }
  } else {
    throw AppError.badRequest(
      'Unsupported file format for AI resume parsing.',
      ERROR_CODES.INVALID_FILE
    );
  }

  let geminiResult;
  try {
    geminiResult = await invokeGeminiStructured({
      systemInstruction: RESUME_PARSE_SYSTEM_INSTRUCTION,
      contents,
      responseSchema: GEMINI_PARSED_RESUME_RESPONSE_SCHEMA,
    });
  } catch (err) {
    await logAiUsage({
      user: req.user,
      operation: 'resume_parse',
      model,
      resourceType: payload.applicationId ? 'application' : 'candidate_profile',
      resourceId: payload.applicationId || payload.candidateProfileId || access.ownerUserId,
      status:
        err.code === ERROR_CODES.AI_TIMEOUT
          ? 'timeout'
          : err.code === ERROR_CODES.AI_QUOTA_EXCEEDED
            ? 'quota_exceeded'
            : 'error',
      latencyMs: Date.now() - startedAt,
      errorCode: err.code || 'ERROR',
    });
    throw err;
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(geminiResult.rawText);
  } catch {
    await logAiUsage({
      user: req.user,
      operation: 'resume_parse',
      model: geminiResult.model,
      resourceType: payload.applicationId ? 'application' : 'candidate_profile',
      resourceId: payload.applicationId || payload.candidateProfileId || access.ownerUserId,
      status: 'validation_failed',
      latencyMs: Date.now() - startedAt,
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
      errorCode: ERROR_CODES.AI_PROVIDER_ERROR,
    });
    throw new AppError('AI returned malformed JSON output.', {
      statusCode: 502,
      code: ERROR_CODES.AI_PROVIDER_ERROR,
    });
  }

  const validated = ParsedResumeSchema.safeParse(parsedJson);
  if (!validated.success) {
    await logAiUsage({
      user: req.user,
      operation: 'resume_parse',
      model: geminiResult.model,
      resourceType: payload.applicationId ? 'application' : 'candidate_profile',
      resourceId: payload.applicationId || payload.candidateProfileId || access.ownerUserId,
      status: 'validation_failed',
      latencyMs: Date.now() - startedAt,
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
      errorCode: ERROR_CODES.AI_PROVIDER_ERROR,
    });
    throw new AppError('AI output failed schema validation.', {
      statusCode: 502,
      code: ERROR_CODES.AI_PROVIDER_ERROR,
    });
  }

  // Persist draft reference on candidate profile if caller owns it or specified it
  await CandidateProfile.findOneAndUpdate(
    { userId: access.ownerUserId },
    {
      $set: {
        'parsedResume.sourceFileKey': payload.cvFileKey,
        'parsedResume.status': 'draft_ready',
        'parsedResume.data': validated.data,
        'parsedResume.updatedAt': new Date(),
      },
    }
  ).catch(() => {});

  await logAiUsage({
    user: req.user,
    operation: 'resume_parse',
    model: geminiResult.model,
    resourceType: payload.applicationId ? 'application' : 'candidate_profile',
    resourceId: payload.applicationId || payload.candidateProfileId || access.ownerUserId,
    status: 'success',
    latencyMs: Date.now() - startedAt,
    inputTokens: geminiResult.inputTokens,
    outputTokens: geminiResult.outputTokens,
  });

  await auditService.log({
    req,
    action: 'ai.resume_parsed',
    resourceType: 'ai',
    resourceId: payload.cvFileKey,
    metadata: { model: geminiResult.model, ownerUserId: access.ownerUserId },
  });

  return {
    status: 'draft_ready',
    parsedResume: validated.data,
    model: geminiResult.model,
    isDraft: true,
    warnings,
  };
}

export async function confirmParsedResume({ payload, req }) {
  const confirmedAt = new Date();

  if (payload.applicationId) {
    const app = await Application.findById(payload.applicationId);
    if (!app) {
      throw AppError.notFound('Application not found');
    }
    const job = await Job.findById(app.jobId)
      .select('createdBy hiringManagerId assignedRecruiters')
      .lean();
    if (!userCanAccessApplication(req.user, app, job)) {
      throw AppError.forbidden('You do not have permission to confirm this resume.');
    }

    app.parsedResumeSnapshot = payload.parsedResume;
    await app.save();

    await CandidateProfile.findOneAndUpdate(
      { userId: app.candidateId },
      {
        $set: {
          'parsedResume.status': 'confirmed',
          'parsedResume.data': payload.parsedResume,
          'parsedResume.confirmedAt': confirmedAt,
          'parsedResume.confirmedBy': req.user.id,
          'parsedResume.updatedAt': confirmedAt,
        },
      }
    ).catch(() => {});

    return {
      status: 'confirmed',
      parsedResume: payload.parsedResume,
      confirmedAt,
    };
  }

  let profile;
  if (payload.candidateProfileId) {
    profile = await CandidateProfile.findById(payload.candidateProfileId);
  } else {
    profile = await CandidateProfile.findOne({ userId: req.user.id });
  }

  if (!profile) {
    throw AppError.notFound('Candidate profile not found');
  }

  if (
    req.user.role === ROLES.CANDIDATE &&
    String(profile.userId) !== String(req.user.id)
  ) {
    throw AppError.forbidden('Candidates may only confirm their own resume.');
  }

  if (req.user.role === ROLES.RECRUITER) {
    const apps = await Application.find({ candidateId: profile.userId })
      .select('jobId assignedRecruiterId')
      .lean();
    const isAssigned = apps.some(
      (a) => String(a.assignedRecruiterId) === String(req.user.id)
    );
    if (!isAssigned) {
      const jobs = await Job.find({ _id: { $in: apps.map((a) => a.jobId) } })
        .select('createdBy assignedRecruiters')
        .lean();
      if (!jobs.some((j) => userCanAccessJob(req.user, j))) {
        throw AppError.forbidden('You do not have permission to confirm this resume.');
      }
    }
  }

  profile.parsedResume = {
    sourceFileKey: profile.parsedResume?.sourceFileKey || profile.cv?.fileKey || null,
    status: 'confirmed',
    data: payload.parsedResume,
    confirmedAt,
    confirmedBy: req.user.id,
    updatedAt: confirmedAt,
  };
  await profile.save();

  return {
    status: 'confirmed',
    parsedResume: payload.parsedResume,
    confirmedAt,
  };
}

export async function generateJobMatch({ payload, req }) {
  const startedAt = Date.now();
  const model = getGeminiModelName();

  let application = null;
  let job = null;
  let profile = null;

  if (payload.applicationId) {
    application = await Application.findById(payload.applicationId);
    if (!application) {
      throw AppError.notFound('Application not found');
    }
    job = await Job.findById(application.jobId).lean();
    if (!job) {
      throw AppError.notFound('Job not found');
    }
    if (!userCanAccessApplication(req.user, application, job)) {
      throw AppError.forbidden('You do not have access to this application.');
    }
    profile = await CandidateProfile.findById(application.candidateProfileId).lean();
  } else {
    job = await Job.findById(payload.jobId).lean();
    if (!job) {
      throw AppError.notFound('Job not found');
    }
    if (!userCanAccessJob(req.user, job)) {
      throw AppError.forbidden('You do not have access to this job.');
    }
    profile = await CandidateProfile.findById(payload.candidateProfileId).lean();
    if (!profile) {
      throw AppError.notFound('Candidate profile not found');
    }
  }

  const anonymizedCandidate = stripCandidatePiiForMatch({
    profile,
    parsedResume:
      application?.parsedResumeSnapshot ||
      (profile?.parsedResume?.status === 'confirmed'
        ? profile.parsedResume.data
        : profile?.parsedResume?.data || null),
  });

  const jobData = {
    title: job.title,
    department: job.department,
    experienceLevel: job.experienceLevel,
    employmentType: job.employmentType,
    workMode: job.workMode,
    description: job.description,
    requirements: job.requirements || [],
    skills: job.skills || [],
  };

  const prompt = buildJobMatchPrompt({ anonymizedCandidate, jobData });

  let geminiResult;
  try {
    geminiResult = await invokeGeminiStructured({
      systemInstruction: JOB_MATCH_SYSTEM_INSTRUCTION,
      contents: prompt,
      responseSchema: GEMINI_JOB_MATCH_RESPONSE_SCHEMA,
    });
  } catch (err) {
    await logAiUsage({
      user: req.user,
      operation: 'job_match',
      model,
      resourceType: application ? 'application' : 'job',
      resourceId: application ? String(application._id) : String(job._id),
      status:
        err.code === ERROR_CODES.AI_TIMEOUT
          ? 'timeout'
          : err.code === ERROR_CODES.AI_QUOTA_EXCEEDED
            ? 'quota_exceeded'
            : 'error',
      latencyMs: Date.now() - startedAt,
      errorCode: err.code || 'ERROR',
    });
    throw err;
  }

  let matchJson;
  try {
    matchJson = JSON.parse(geminiResult.rawText);
  } catch {
    await logAiUsage({
      user: req.user,
      operation: 'job_match',
      model: geminiResult.model,
      resourceType: application ? 'application' : 'job',
      resourceId: application ? String(application._id) : String(job._id),
      status: 'validation_failed',
      latencyMs: Date.now() - startedAt,
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
      errorCode: ERROR_CODES.AI_PROVIDER_ERROR,
    });
    throw new AppError('AI returned malformed JSON output.', {
      statusCode: 502,
      code: ERROR_CODES.AI_PROVIDER_ERROR,
    });
  }

  const validated = JobMatchSchema.safeParse(matchJson);
  if (!validated.success) {
    await logAiUsage({
      user: req.user,
      operation: 'job_match',
      model: geminiResult.model,
      resourceType: application ? 'application' : 'job',
      resourceId: application ? String(application._id) : String(job._id),
      status: 'validation_failed',
      latencyMs: Date.now() - startedAt,
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
      errorCode: ERROR_CODES.AI_PROVIDER_ERROR,
    });
    throw new AppError('AI output failed schema validation.', {
      statusCode: 502,
      code: ERROR_CODES.AI_PROVIDER_ERROR,
    });
  }

  const result = {
    ...validated.data,
    isAdvisoryOnly: true,
    disclaimer: AI_ADVISORY_DISCLAIMER,
  };

  if (application) {
    application.aiMatchSummary = {
      score: result.advisoryScore,
      label: result.label,
      matchedCriteria: result.matchedCriteria,
      skillGaps: result.skillGaps,
      evidenceSnippets: result.evidenceSnippets,
      explanation: result.explanation,
      isAdvisoryOnly: true,
      generatedAt: new Date(),
      generatedBy: req.user.id,
    };
    await application.save();
  }

  await logAiUsage({
    user: req.user,
    operation: 'job_match',
    model: geminiResult.model,
    resourceType: application ? 'application' : 'job',
    resourceId: application ? String(application._id) : String(job._id),
    status: 'success',
    latencyMs: Date.now() - startedAt,
    inputTokens: geminiResult.inputTokens,
    outputTokens: geminiResult.outputTokens,
  });

  await auditService.log({
    req,
    action: 'ai.match_generated',
    resourceType: 'ai',
    resourceId: application ? String(application._id) : String(job._id),
    metadata: { model: geminiResult.model, advisoryScore: result.advisoryScore },
  });

  return result;
}
