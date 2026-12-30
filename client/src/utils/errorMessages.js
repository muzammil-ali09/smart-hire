export const USER_ERROR_MESSAGES = {
  GENERIC: 'Something went wrong. Please try again.',
  NETWORK: 'Unable to connect to the server.',
  TIMEOUT: 'Unable to connect to the server. The request took too long.',
  NOT_FOUND: 'Record not found.',
  FORBIDDEN: "You don't have permission to perform this action.",
  UNAUTHORIZED: 'Please sign in to continue.',
  SESSION_EXPIRED: 'Your session has expired. Please sign in again.',
  VALIDATION_REQUIRED: 'Please enter all required fields.',
  VALIDATION_INVALID: 'Please check the highlighted fields and try again.',
  SAVE_FAILED: 'Unable to save your changes.',
  DELETE_FAILED: 'Unable to delete this record.',
  DUPLICATE: 'This record already exists.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
};

const SAFE_AI_ERROR_CODES = new Set([
  'AI_QUOTA_EXCEEDED',
  'AI_TIMEOUT',
  'AI_PROVIDER_ERROR',
]);

const AI_ERROR_FALLBACKS = {
  AI_QUOTA_EXCEEDED:
    'AI features are temporarily unavailable. Please try again later or continue manually.',
  AI_TIMEOUT: 'The AI service took too long to respond. Please try again.',
  AI_PROVIDER_ERROR:
    'Unable to process this request with AI right now. Please try again.',
};

const INTERNAL_FIELD_EXACT = new Set([
  '__v',
  '_id',
  'tokenHash',
  'passwordHash',
  'cvFileKey',
  'fileKey',
  'candidateProfileId',
  'applicationId',
  'jobId',
  'recruiterId',
  'assignedRecruiters',
  'token',
  'body',
  'params',
  'query',
]);

const INTERNAL_FIELD_PREFIXES = ['params.', 'query.'];

const FIELD_LABEL_OVERRIDES = {
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email address',
  password: 'Password',
  newPassword: 'New password',
  confirmPassword: 'Confirm password',
  department: 'Department',
  role: 'Role',
  status: 'Status',
  title: 'Title',
  location: 'Location',
  workMode: 'Work mode',
  employmentType: 'Employment type',
  experienceLevel: 'Experience level',
  description: 'Description',
  requirements: 'Requirements',
  skills: 'Skills',
  openings: 'Openings',
  applicationDeadline: 'Application deadline',
  hiringManagerId: 'Hiring manager',
  'salaryRange.min': 'Minimum salary',
  'salaryRange.max': 'Maximum salary',
  'salaryRange.currency': 'Salary currency',
  headline: 'Headline',
  summary: 'Summary',
  phone: 'Phone number',
  yearsOfExperience: 'Years of experience',
  linkedinUrl: 'LinkedIn URL',
  githubUrl: 'GitHub URL',
  portfolioUrl: 'Portfolio URL',
  coverLetter: 'Cover letter',
  newStage: 'New stage',
  notes: 'Notes',
  round: 'Round',
  interviewType: 'Interview type',
  timezone: 'Timezone',
  scheduledStartUtc: 'Start date and time',
  scheduledEndUtc: 'End date and time',
  meetingLinkOrLocation: 'Meeting link or location',
  interviewerIds: 'Interviewers',
  rating: 'Overall rating',
  recommendation: 'Recommendation',
  technicalScore: 'Technical score',
  communicationScore: 'Communication score',
  'education.institution': 'Institution',
  'education.degree': 'Degree',
  'education.fieldOfStudy': 'Field of study',
  'education.startDate': 'Start date',
  'education.endDate': 'End date',
  'education.description': 'Description',
  'experience.company': 'Company',
  'experience.title': 'Job title',
  'experience.location': 'Location',
  'experience.startDate': 'Start date',
  'experience.endDate': 'End date',
  'experience.highlights': 'Highlights',
  'projects.name': 'Project name',
  'projects.description': 'Project description',
  'projects.technologies': 'Technologies',
  'projects.url': 'Project URL',
  strengths: 'Strengths',
  concerns: 'Concerns',
};

const TECHNICAL_PATTERNS = [
  /network error/i,
  /timeout of\s+\d+/i,
  /request failed with status code/i,
  /\bECONNREFUSED\b/i,
  /\bENOTFOUND\b/i,
  /\bECONNRESET\b/i,
  /\bETIMEDOUT\b/i,
  /\bERR_[A-Z0-9_]+/,
  /\bCastError\b/,
  /\bValidationError\b/,
  /\bMongoServerError\b/,
  /\bMongoError\b/,
  /\bTypeError\b/,
  /\bReferenceError\b/,
  /\bSyntaxError\b/,
  /JSON\.parse/i,
  /unexpected token/i,
  /\bat Object\./,
  /\bat\s+\S+\s+\(/,
  /\bstack\s*trace\b/i,
  /\bE11000\b/,
  /cannot read propert/i,
  /is not a function/i,
  /undefined is not/i,
  /missing accessToken/i,
];

/**
 * Returns true if a message looks like a raw technical / stack / library error.
 */
export function looksTechnical(message) {
  if (!message || typeof message !== 'string') return false;
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(message));
}

function isInternalField(rawField) {
  if (!rawField || typeof rawField !== 'string') return true;
  const trimmed = rawField.trim();
  if (!trimmed) return true;
  if (INTERNAL_FIELD_EXACT.has(trimmed)) return true;
  if (INTERNAL_FIELD_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) return true;

  const segments = trimmed.split('.');
  return segments.some((seg) => INTERNAL_FIELD_EXACT.has(seg));
}

function normalizeFieldKey(rawField) {
  const trimmed = String(rawField || '').trim();
  return trimmed.startsWith('body.') ? trimmed.slice(5) : trimmed;
}

export function humanizeFieldLabel(field) {
  if (!field || typeof field !== 'string') return 'Field';
  const normalized = normalizeFieldKey(field);
  const withoutIndices = normalized
    .split('.')
    .filter((segment) => segment !== '' && !/^\d+$/.test(segment))
    .join('.');
  const cleanPath = withoutIndices.startsWith('parsedResume.')
    ? withoutIndices.slice('parsedResume.'.length)
    : withoutIndices;

  if (FIELD_LABEL_OVERRIDES[cleanPath]) {
    return FIELD_LABEL_OVERRIDES[cleanPath];
  }

  // For nested array/object paths like education.0.institution, prefer the leaf override/label
  const segments = cleanPath.split('.').filter(Boolean);
  const leaf = segments[segments.length - 1] || cleanPath;
  if (FIELD_LABEL_OVERRIDES[leaf]) {
    return FIELD_LABEL_OVERRIDES[leaf];
  }

  const cleaned = leaf
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  if (!cleaned) return 'Field';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

/**
 * Converts backend error.details ([{ field, label?, message }]) into:
 * - fieldErrors: { [field]: friendlyMessage }
 * - list: [{ field, label, message }]
 * Filters out internal/backend-only technical field keys.
 */
export function mapFieldErrors(details) {
  const fieldErrors = {};
  const list = [];

  if (!Array.isArray(details)) {
    return { fieldErrors, list };
  }

  for (const item of details) {
    if (!item || typeof item !== 'object') continue;
    const rawField = typeof item.field === 'string' ? item.field.trim() : '';
    if (!rawField) continue;

    // Filter bare internal containers (body, params, query) and params.*/query.* paths
    if (rawField === 'body' || isInternalField(rawField)) {
      if (!rawField.startsWith('body.')) continue;
    }

    const field = normalizeFieldKey(rawField);
    if (!field || isInternalField(field)) continue;

    const rawMessage = typeof item.message === 'string' ? item.message.trim() : '';
    const message =
      rawMessage && !looksTechnical(rawMessage)
        ? rawMessage
        : 'Please enter a valid value.';

    const label =
      typeof item.label === 'string' && item.label.trim() && !looksTechnical(item.label)
        ? item.label.trim()
        : humanizeFieldLabel(field);

    if (!(field in fieldErrors)) {
      fieldErrors[field] = message;
    }

    list.push({ field, label, message });
  }

  return { fieldErrors, list };
}

function getActionFallback(action, customFallback) {
  if (action === 'save') return USER_ERROR_MESSAGES.SAVE_FAILED;
  if (action === 'delete') return USER_ERROR_MESSAGES.DELETE_FAILED;
  if (customFallback && !looksTechnical(customFallback)) return customFallback;
  return USER_ERROR_MESSAGES.GENERIC;
}

/**
 * Maps any Axios / API / runtime error into a safe, user-friendly object:
 * { code, message, fieldErrors, details, status }
 */
export function getUserFriendlyError(error, { action, fallback } = {}) {
  const status = error?.response?.status;
  const errObj = error?.response?.data?.error;
  const backendCode = errObj?.code;
  const rawMessage = typeof errObj?.message === 'string' ? errObj.message.trim() : '';
  const safeBackendMessage = rawMessage && !looksTechnical(rawMessage) ? rawMessage : '';

  // Timeout errors (with or without response)
  if (
    error?.code === 'ECONNABORTED' ||
    error?.code === 'ETIMEDOUT' ||
    /timeout of/i.test(error?.message || '')
  ) {
    return {
      code: 'TIMEOUT',
      message: USER_ERROR_MESSAGES.TIMEOUT,
      fieldErrors: {},
      details: [],
      status,
    };
  }

  // No HTTP response / network errors
  if (!error?.response || error?.code === 'ERR_NETWORK') {
    return {
      code: 'NETWORK_ERROR',
      message: USER_ERROR_MESSAGES.NETWORK,
      fieldErrors: {},
      details: [],
      status,
    };
  }

  // 403 Forbidden
  if (status === 403) {
    const isGenericForbidden =
      !safeBackendMessage ||
      /^(forbidden|access denied|insufficient permissions)\.?$/i.test(safeBackendMessage);
    return {
      code: backendCode || 'FORBIDDEN',
      message: isGenericForbidden ? USER_ERROR_MESSAGES.FORBIDDEN : safeBackendMessage,
      fieldErrors: {},
      details: [],
      status,
    };
  }

  // 404 Not Found
  if (status === 404) {
    return {
      code: backendCode || 'NOT_FOUND',
      message: USER_ERROR_MESSAGES.NOT_FOUND,
      fieldErrors: {},
      details: [],
      status,
    };
  }

  // 401 Unauthorized / Session Expired
  if (status === 401) {
    const isExpired =
      backendCode === 'SESSION_EXPIRED' ||
      backendCode === 'TOKEN_EXPIRED' ||
      backendCode === 'REFRESH_TOKEN_INVALID' ||
      /session.*expired|token.*expired|refresh\s*token/i.test(rawMessage);
    const message = isExpired
      ? USER_ERROR_MESSAGES.SESSION_EXPIRED
      : safeBackendMessage || USER_ERROR_MESSAGES.UNAUTHORIZED;
    return {
      code: backendCode || (isExpired ? 'SESSION_EXPIRED' : 'UNAUTHORIZED'),
      message,
      fieldErrors: {},
      details: [],
      status,
    };
  }

  // 429 Rate Limited (preserve safe AI quota/rate messages if present)
  if (status === 429) {
    if (backendCode && SAFE_AI_ERROR_CODES.has(backendCode)) {
      return {
        code: backendCode,
        message: safeBackendMessage || AI_ERROR_FALLBACKS[backendCode],
        fieldErrors: {},
        details: [],
        status,
      };
    }
    return {
      code: backendCode || 'RATE_LIMITED',
      message: USER_ERROR_MESSAGES.RATE_LIMITED,
      fieldErrors: {},
      details: [],
      status,
    };
  }

  // 5xx Server Errors — never leak raw backend technical text
  if (status >= 500) {
    if (backendCode && SAFE_AI_ERROR_CODES.has(backendCode)) {
      return {
        code: backendCode,
        message: safeBackendMessage || AI_ERROR_FALLBACKS[backendCode],
        fieldErrors: {},
        details: [],
        status,
      };
    }

    return {
      code: backendCode || 'SERVER_ERROR',
      message: getActionFallback(action, fallback),
      fieldErrors: {},
      details: [],
      status,
    };
  }

  // Validation errors (400 / VALIDATION_ERROR)
  const { fieldErrors, list } = mapFieldErrors(errObj?.details);
  if (backendCode === 'VALIDATION_ERROR' || status === 400) {
    let message = safeBackendMessage;
    if (!message) {
      const hasRequiredIssue = list.some((item) => /required/i.test(item.message));
      if (hasRequiredIssue) {
        message = USER_ERROR_MESSAGES.VALIDATION_REQUIRED;
      } else if (list.length > 0 || backendCode === 'VALIDATION_ERROR') {
        message = USER_ERROR_MESSAGES.VALIDATION_INVALID;
      } else {
        message = getActionFallback(action, fallback);
      }
    }

    return {
      code: backendCode || 'VALIDATION_ERROR',
      message,
      fieldErrors,
      details: list,
      status,
    };
  }

  // 409 Conflict / Duplicate
  if (status === 409) {
    return {
      code: backendCode || 'CONFLICT',
      message: safeBackendMessage || USER_ERROR_MESSAGES.DUPLICATE,
      fieldErrors,
      details: list,
      status,
    };
  }

  // Fallback for any other status
  return {
    code: backendCode || 'UNKNOWN_ERROR',
    message: safeBackendMessage || getActionFallback(action, fallback),
    fieldErrors,
    details: list,
    status,
  };
}
