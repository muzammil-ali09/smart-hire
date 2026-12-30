import { env } from '../config/env.js';

export const USER_ERROR_MESSAGES = Object.freeze({
  INTERNAL_ERROR: 'Something went wrong. Please try again.',
  NOT_FOUND: 'Record not found.',
  FORBIDDEN: "You don't have permission to perform this action.",
  UNAUTHORIZED: 'Please sign in to continue.',
  INVALID_CREDENTIALS: 'Invalid email or password. Please try again.',
  REFRESH_TOKEN_INVALID: 'Your session has expired. Please sign in again.',
  ACCOUNT_DISABLED: 'Your account is currently disabled. Please contact support.',
  EMAIL_NOT_VERIFIED: 'Please verify your email address before continuing.',
  VALIDATION_REQUIRED: 'Please enter all required fields.',
  VALIDATION_INVALID: 'Please check the highlighted fields and try again.',
  QUERY_INVALID: 'Invalid filter or search options. Please try again.',
  SAVE_FAILED: 'Unable to save your changes.',
  DELETE_FAILED: 'Unable to delete this record.',
  DUPLICATE_RESOURCE: 'This record already exists.',
  FILE_TOO_LARGE: `The uploaded file is too large. Maximum allowed size is ${env.CV_MAX_SIZE_MB} MB.`,
  INVALID_FILE: 'Please upload a valid PDF, DOC, or DOCX file.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
  AI_TIMEOUT: 'The AI service took too long to respond. Please try again.',
  AI_QUOTA_EXCEEDED:
    'AI features are temporarily unavailable. Please try again later or continue manually.',
  AI_PROVIDER_ERROR:
    'Unable to process this request with AI right now. Please try again.',
  INTERVIEW_CONFLICT:
    'One or more interviewers already have another interview scheduled at this time.',
  INVALID_STATE_TRANSITION: 'This action is not allowed in the current status.',
});

export function getFileTooLargeMessage() {
  return `The uploaded file is too large. Maximum allowed size is ${env.CV_MAX_SIZE_MB} MB.`;
}

/**
 * Explicit allowlist of user-facing form fields mapped to human-readable labels.
 * Any field NOT present here (e.g. params.*, query.*, cvFileKey, fileKey,
 * candidateProfileId, applicationId, jobId, recruiterId,
 * assignedRecruiters, tokenHash, token, unknown strict keys, etc.) is treated as
 * an internal/backend field and must never be exposed in API validation details.
 */
export const FIELD_LABELS = Object.freeze({
  // Auth & User profile
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email address',
  password: 'Password',
  newPassword: 'New password',
  phone: 'Phone number',
  timezone: 'Timezone',
  role: 'Role',
  status: 'Status',
  jobTitle: 'Job title',

  // Jobs
  title: 'Job title',
  department: 'Department',
  location: 'Location',
  workMode: 'Work mode',
  employmentType: 'Employment type',
  experienceLevel: 'Experience level',
  description: 'Description',
  requirements: 'Requirements',
  skills: 'Skills',
  salaryRange: 'Salary range',
  'salaryRange.min': 'Minimum salary',
  'salaryRange.max': 'Maximum salary',
  'salaryRange.currency': 'Currency',
  'salaryRange.isPublic': 'Show salary publicly',
  applicationDeadline: 'Application deadline',
  openings: 'Number of openings',
  hiringManagerId: 'Hiring manager',

  // Candidate profile
  headline: 'Professional headline',
  summary: 'Summary',
  linkedinUrl: 'LinkedIn URL',
  portfolioUrl: 'Portfolio URL',
  githubUrl: 'GitHub URL',
  yearsOfExperience: 'Years of experience',
  education: 'Education',
  'education.institution': 'Institution',
  'education.degree': 'Degree',
  'education.fieldOfStudy': 'Field of study',
  'education.startDate': 'Start date',
  'education.endDate': 'End date',
  'education.description': 'Description',
  experience: 'Work experience',
  'experience.company': 'Company',
  'experience.title': 'Job title',
  'experience.location': 'Location',
  'experience.startDate': 'Start date',
  'experience.endDate': 'End date',
  'experience.isCurrent': 'Currently working here',
  'experience.highlights': 'Highlights',
  projects: 'Projects',
  'projects.name': 'Project name',
  'projects.description': 'Project description',
  'projects.technologies': 'Technologies',
  'projects.url': 'Project URL',

  // Applications
  coverLetter: 'Cover letter',
  reason: 'Reason',
  newStage: 'Stage',
  notes: 'Notes',

  // Interviews & Feedback
  round: 'Interview round',
  interviewType: 'Interview type',
  scheduledStartUtc: 'Start time',
  scheduledEndUtc: 'End time',
  meetingLinkOrLocation: 'Meeting link or location',
  interviewerIds: 'Interviewers',
  rating: 'Rating',
  recommendation: 'Recommendation',
  strengths: 'Strengths',
  concerns: 'Concerns',
  technicalScore: 'Technical score',
  communicationScore: 'Communication score',
});

const URL_FIELDS = new Set([
  'linkedinUrl',
  'portfolioUrl',
  'githubUrl',
  'projects.url',
  'url',
]);

const DATE_FIELDS = new Set(['applicationDeadline']);
const DATETIME_FIELDS = new Set(['scheduledStartUtc', 'scheduledEndUtc']);

const INTERNAL_MESSAGE_PATTERNS = [
  /objectid/i,
  /iana/i,
  /utc iso/i,
  /regex/i,
  /expected\s+(string|number|boolean|object|array)/i,
  /received\s+(undefined|null|nan|string|number|object)/i,
  /unrecognized\s+key/i,
  /invalid_type/i,
  /too_small/i,
  /too_big/i,
  /filekey/i,
  /candidateprofileid/i,
  /applicationid/i,
  /jobid/i,
  /recruiterid/i,
  /hiringmanagerid/i,
  /assignedrecruiters/i,
  /tokenhash/i,
  /scheduledendutc/i,
  /scheduledstartutc/i,
  /salaryrange\.(min|max)/i,
];

const CUSTOM_MESSAGE_MAP = new Map([
  ['Invalid IANA timezone identifier', { message: 'Please select a valid timezone.' }],
  [
    'salaryRange.max must be greater than or equal to salaryRange.min',
    {
      field: 'salaryRange.max',
      message: 'Maximum salary must be greater than or equal to minimum salary.',
    },
  ],
  [
    'Valid UTC ISO timestamps are required for start and end times.',
    {
      field: 'scheduledStartUtc',
      message: 'Please select valid start and end times.',
    },
  ],
  [
    'scheduledEndUtc must be after scheduledStartUtc.',
    {
      field: 'scheduledEndUtc',
      message: 'End time must be after start time.',
    },
  ],
  [
    'Interview duration cannot exceed 8 hours.',
    {
      field: 'scheduledEndUtc',
      message: 'Interview duration cannot exceed 8 hours.',
    },
  ],
  [
    'At least one interviewer is required',
    {
      field: 'interviewerIds',
      message: 'Please select at least one interviewer.',
      isRequired: true,
    },
  ],
  [
    'Password is required',
    {
      field: 'password',
      message: 'Password is required.',
      isRequired: true,
    },
  ],
]);

/**
 * Strips numeric array indices (e.g. "education.0.institution" -> "education.institution")
 * and optional "parsedResume." prefix for allowlist/label lookup.
 */
export function normalizeFieldKey(fieldPath = '') {
  if (!fieldPath || typeof fieldPath !== 'string') return '';
  const withoutIndices = fieldPath
    .split('.')
    .filter((segment) => segment !== '' && !/^\d+$/.test(segment))
    .join('.');
  if (withoutIndices.startsWith('parsedResume.')) {
    return withoutIndices.slice('parsedResume.'.length);
  }
  return withoutIndices;
}

export function isUserFacingField(fieldPath) {
  if (!fieldPath || typeof fieldPath !== 'string') return false;
  if (
    fieldPath === 'body' ||
    fieldPath.startsWith('params.') ||
    fieldPath.startsWith('query.')
  ) {
    return false;
  }
  const normalized = normalizeFieldKey(fieldPath);
  return Object.hasOwn(FIELD_LABELS, normalized);
}

export function getFieldLabel(fieldPath) {
  const normalized = normalizeFieldKey(fieldPath);
  return FIELD_LABELS[normalized] || 'Field';
}

function isSafeHumanMessage(message) {
  if (!message || typeof message !== 'string') return false;
  return !INTERNAL_MESSAGE_PATTERNS.some((pattern) => pattern.test(message));
}

function formatPasswordRuleMessage(label, message) {
  if (!isSafeHumanMessage(message)) return null;
  if (message.startsWith('Password must ')) {
    return `${label} must ${message.slice('Password must '.length)}`;
  }
  if (message.startsWith('Password cannot ')) {
    return `${label} cannot ${message.slice('Password cannot '.length)}`;
  }
  return message.endsWith('.') ? message : `${message}.`;
}

function formatFriendlyMessage(issue, field, normalized, label) {
  const mappedCustom = CUSTOM_MESSAGE_MAP.get(issue.message);
  if (mappedCustom) {
    return {
      field: mappedCustom.field || field,
      message: mappedCustom.message,
      isRequired: Boolean(mappedCustom.isRequired),
    };
  }

  switch (issue.code) {
    case 'invalid_type': {
      if (issue.received === 'undefined' || issue.received === 'null') {
        return { field, message: `${label} is required.`, isRequired: true };
      }
      return {
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
        isRequired: false,
      };
    }

    case 'too_small': {
      if (issue.type === 'string') {
        if (issue.minimum <= 1) {
          return { field, message: `${label} is required.`, isRequired: true };
        }
        return {
          field,
          message: `${label} must be at least ${issue.minimum} characters long.`,
          isRequired: false,
        };
      }
      if (issue.type === 'array') {
        if (normalized === 'interviewerIds' && issue.minimum <= 1) {
          return {
            field,
            message: 'Please select at least one interviewer.',
            isRequired: true,
          };
        }
        if (issue.minimum <= 1) {
          return {
            field,
            message: `Please add at least one ${label.toLowerCase()} entry.`,
            isRequired: true,
          };
        }
        return {
          field,
          message: `${label} must contain at least ${issue.minimum} items.`,
          isRequired: false,
        };
      }
      if (issue.type === 'number') {
        return {
          field,
          message: `${label} must be at least ${issue.minimum}.`,
          isRequired: false,
        };
      }
      return {
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
        isRequired: false,
      };
    }

    case 'too_big': {
      if (issue.type === 'string') {
        return {
          field,
          message: `${label} cannot exceed ${issue.maximum} characters.`,
          isRequired: false,
        };
      }
      if (issue.type === 'array') {
        return {
          field,
          message: `${label} cannot contain more than ${issue.maximum} items.`,
          isRequired: false,
        };
      }
      if (issue.type === 'number') {
        return {
          field,
          message: `${label} cannot exceed ${issue.maximum}.`,
          isRequired: false,
        };
      }
      return {
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
        isRequired: false,
      };
    }

    case 'invalid_string': {
      if (issue.validation === 'email') {
        return {
          field,
          message: 'Please enter a valid email address.',
          isRequired: false,
        };
      }
      if (issue.validation === 'url') {
        return {
          field,
          message: `Please enter a valid URL for ${label.toLowerCase()}.`,
          isRequired: false,
        };
      }
      if (issue.validation === 'datetime') {
        return {
          field,
          message: `Please select a valid date and time for ${label.toLowerCase()}.`,
          isRequired: false,
        };
      }
      if (issue.validation === 'date') {
        return {
          field,
          message: `Please select a valid date for ${label.toLowerCase()}.`,
          isRequired: false,
        };
      }
      if (issue.validation === 'regex') {
        if (normalized === 'password' || normalized === 'newPassword') {
          const passwordMsg = formatPasswordRuleMessage(label, issue.message);
          if (passwordMsg) {
            return { field, message: passwordMsg, isRequired: false };
          }
        }
        return {
          field,
          message: `Please enter a valid ${label.toLowerCase()}.`,
          isRequired: false,
        };
      }
      return {
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
        isRequired: false,
      };
    }

    case 'invalid_enum_value':
    case 'invalid_literal':
      return {
        field,
        message: `Please select a valid option for ${label.toLowerCase()}.`,
        isRequired: false,
      };

    case 'invalid_union': {
      if (URL_FIELDS.has(normalized)) {
        return {
          field,
          message: `Please enter a valid URL for ${label.toLowerCase()}.`,
          isRequired: false,
        };
      }
      if (DATE_FIELDS.has(normalized)) {
        return {
          field,
          message: `Please select a valid date for ${label.toLowerCase()}.`,
          isRequired: false,
        };
      }
      if (DATETIME_FIELDS.has(normalized)) {
        return {
          field,
          message: `Please select a valid date and time for ${label.toLowerCase()}.`,
          isRequired: false,
        };
      }
      return {
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
        isRequired: false,
      };
    }

    case 'custom': {
      if (isSafeHumanMessage(issue.message)) {
        const clean = issue.message.endsWith('.') ? issue.message : `${issue.message}.`;
        return { field, message: clean, isRequired: false };
      }
      return {
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
        isRequired: false,
      };
    }

    default:
      return {
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
        isRequired: false,
      };
  }
}

/**
 * Classifies and formats a single Zod issue into a user-facing detail object
 * `{ field, label, message, isRequired }`, or returns `null` if the issue is
 * strictly internal/backend-only (such as unknown strict keys or IDs).
 */
export function formatValidationIssue(issue) {
  if (!issue || issue.code === 'unrecognized_keys') {
    return null;
  }

  const rawField = Array.isArray(issue.path) ? issue.path.join('.') : '';

  // Handle known root/object custom refinements that map to a specific user-facing field
  const mappedCustom = CUSTOM_MESSAGE_MAP.get(issue.message);
  const candidateField = rawField || mappedCustom?.field || '';

  if (!isUserFacingField(candidateField)) {
    return null;
  }

  const normalized = normalizeFieldKey(candidateField);
  const label = getFieldLabel(candidateField);
  const formatted = formatFriendlyMessage(issue, candidateField, normalized, label);

  if (!isUserFacingField(formatted.field)) {
    return null;
  }

  const finalLabel = getFieldLabel(formatted.field);
  return {
    field: formatted.field,
    label: finalLabel,
    message: formatted.message,
    isRequired: formatted.isRequired,
  };
}

/**
 * Formats a list of Zod issues into a clean user-facing response payload:
 * `{ message, details }` where `details` contains ONLY allowlisted user-facing fields.
 */
export function formatZodIssuesForUser(issues = []) {
  const details = [];
  const seen = new Set();
  let hasRequired = false;

  for (const issue of issues) {
    const formatted = formatValidationIssue(issue);
    if (!formatted) continue;

    const dedupeKey = `${formatted.field}::${formatted.message}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    if (formatted.isRequired) {
      hasRequired = true;
    }

    details.push({
      field: formatted.field,
      label: formatted.label,
      message: formatted.message,
    });
  }

  if (details.length === 0) {
    return {
      message: USER_ERROR_MESSAGES.VALIDATION_INVALID,
      details: undefined,
    };
  }

  return {
    message: hasRequired
      ? USER_ERROR_MESSAGES.VALIDATION_REQUIRED
      : USER_ERROR_MESSAGES.VALIDATION_INVALID,
    details,
  };
}

/**
 * Formats a Mongoose ValidationError into user-friendly `{ message, details }`
 * without exposing schema internals or backend-only fields.
 */
export function formatMongooseValidationError(err) {
  const details = [];
  let hasRequired = false;

  for (const fieldError of Object.values(err?.errors || {})) {
    const path = fieldError?.path || '';
    if (!isUserFacingField(path)) continue;

    const label = getFieldLabel(path);
    let message;

    switch (fieldError?.kind) {
      case 'required':
        hasRequired = true;
        message = `${label} is required.`;
        break;
      case 'minlength':
        message = `${label} must be at least ${fieldError.properties?.minlength} characters long.`;
        break;
      case 'maxlength':
        message = `${label} cannot exceed ${fieldError.properties?.maxlength} characters.`;
        break;
      case 'min':
        message = `${label} must be at least ${fieldError.properties?.min}.`;
        break;
      case 'max':
        message = `${label} cannot exceed ${fieldError.properties?.max}.`;
        break;
      case 'enum':
        message = `Please select a valid option for ${label.toLowerCase()}.`;
        break;
      default:
        message = `Please enter a valid ${label.toLowerCase()}.`;
        break;
    }

    details.push({ field: path, label, message });
  }

  if (details.length === 0) {
    return {
      message: USER_ERROR_MESSAGES.SAVE_FAILED,
      details: undefined,
    };
  }

  return {
    message: hasRequired
      ? USER_ERROR_MESSAGES.VALIDATION_REQUIRED
      : USER_ERROR_MESSAGES.VALIDATION_INVALID,
    details,
  };
}

/**
 * Maps MongoDB duplicate key (11000) errors to plain user-facing messages
 * without exposing raw index names or keyPattern internals.
 */
export function formatDuplicateKeyMessage(err) {
  const keySet = new Set([
    ...Object.keys(err?.keyPattern || {}),
    ...Object.keys(err?.keyValue || {}),
  ]);

  if (keySet.has('jobId') && keySet.has('candidateId')) {
    return 'You have already applied for this job.';
  }
  if (keySet.has('email')) {
    return 'An account with this email address already exists.';
  }
  if (keySet.has('slug')) {
    return 'A job with this title already exists.';
  }
  if (keySet.has('interviewId') && keySet.has('interviewerId')) {
    return 'Feedback has already been submitted for this interview.';
  }

  return USER_ERROR_MESSAGES.DUPLICATE_RESOURCE;
}
