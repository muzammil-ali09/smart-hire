export const ROLES = Object.freeze({
  ADMIN: 'admin',
  HR_MANAGER: 'hr_manager',
  RECRUITER: 'recruiter',
  HIRING_MANAGER: 'hiring_manager',
  CANDIDATE: 'candidate',
});

export const STAFF_ROLES = Object.freeze([
  ROLES.ADMIN,
  ROLES.HR_MANAGER,
  ROLES.RECRUITER,
  ROLES.HIRING_MANAGER,
]);

export const ALL_ROLES = Object.freeze([...STAFF_ROLES, ROLES.CANDIDATE]);

export const USER_STATUSES = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  DEACTIVATED: 'deactivated',
});

export const JOB_STATUSES = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  CLOSED: 'closed',
  ARCHIVED: 'archived',
});

export const WORK_MODES = Object.freeze(['onsite', 'remote', 'hybrid']);

export const EMPLOYMENT_TYPES = Object.freeze([
  'full_time',
  'part_time',
  'contract',
  'internship',
  'temporary',
]);

export const EXPERIENCE_LEVELS = Object.freeze([
  'entry',
  'mid',
  'senior',
  'lead',
  'executive',
]);

export const STAGES = Object.freeze({
  APPLIED: 'Applied',
  SCREENING: 'Screening',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  HIRED: 'Hired',
  REJECTED: 'Rejected',
});

export const ALL_STAGES = Object.freeze(Object.values(STAGES));

export const STAGE_TRANSITIONS = Object.freeze({
  [STAGES.APPLIED]: [STAGES.SCREENING, STAGES.REJECTED],
  [STAGES.SCREENING]: [STAGES.SHORTLISTED, STAGES.REJECTED],
  [STAGES.SHORTLISTED]: [STAGES.INTERVIEW, STAGES.REJECTED],
  [STAGES.INTERVIEW]: [STAGES.OFFER, STAGES.REJECTED],
  [STAGES.OFFER]: [STAGES.HIRED, STAGES.REJECTED],
  [STAGES.HIRED]: [],
  [STAGES.REJECTED]: [],
});

export const HIRING_MANAGER_ALLOWED_STAGES = Object.freeze([
  STAGES.INTERVIEW,
  STAGES.OFFER,
  STAGES.REJECTED,
]);

export const ADMIN_OVERRIDE_FROM_REJECTED_TARGETS = Object.freeze([
  STAGES.SCREENING,
  STAGES.SHORTLISTED,
]);

export const INTERVIEW_TYPES = Object.freeze([
  'phone',
  'video',
  'onsite',
  'technical',
  'panel',
  'final',
]);

export const INTERVIEW_STATUSES = Object.freeze({
  SCHEDULED: 'scheduled',
  RESCHEDULED: 'rescheduled',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
});

export const FEEDBACK_RECOMMENDATIONS = Object.freeze([
  'strong_hire',
  'hire',
  'neutral',
  'no_hire',
  'strong_no_hire',
]);

export const NOTIFICATION_TYPES = Object.freeze({
  APPLICATION_RECEIVED: 'application_received',
  APPLICATION_STAGE_CHANGED: 'application_stage_changed',
  APPLICATION_WITHDRAWN: 'application_withdrawn',
  INTERVIEW_SCHEDULED: 'interview_scheduled',
  INTERVIEW_RESCHEDULED: 'interview_rescheduled',
  INTERVIEW_CANCELLED: 'interview_cancelled',
  FEEDBACK_SUBMITTED: 'feedback_submitted',
  RECRUITER_ASSIGNED: 'recruiter_assigned',
  SYSTEM: 'system',
});

export const ALLOWED_CV_EXTENSIONS = Object.freeze(['.pdf', '.doc', '.docx']);

export const ALLOWED_CV_MIME_TYPES = Object.freeze([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_STATE_TRANSITION: 'INVALID_STATE_TRANSITION',
  INVALID_FILE: 'INVALID_FILE',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  REFRESH_TOKEN_INVALID: 'REFRESH_TOKEN_INVALID',
  FORBIDDEN: 'FORBIDDEN',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_RESOURCE: 'DUPLICATE_RESOURCE',
  INTERVIEW_CONFLICT: 'INTERVIEW_CONFLICT',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  RATE_LIMITED: 'RATE_LIMITED',
  AI_PROVIDER_ERROR: 'AI_PROVIDER_ERROR',
  AI_QUOTA_EXCEEDED: 'AI_QUOTA_EXCEEDED',
  AI_TIMEOUT: 'AI_TIMEOUT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

export function isValidTimezone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: GMT });
    return true;
  } catch {
    return false;
  }
}

export const AI_ADVISORY_DISCLAIMER =
  'AI output is strictly advisory and must not be used to make automated hiring or rejection decisions.';
