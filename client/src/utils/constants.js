export const ROLES = {
  ADMIN: 'admin',
  HR_MANAGER: 'hr_manager',
  RECRUITER: 'recruiter',
  HIRING_MANAGER: 'hiring_manager',
  CANDIDATE: 'candidate',
};

export const STAFF_ROLES = [
  ROLES.ADMIN,
  ROLES.HR_MANAGER,
  ROLES.RECRUITER,
  ROLES.HIRING_MANAGER,
];

export const ROLE_LABELS = {
  admin: 'Admin',
  hr_manager: 'HR Manager',
  recruiter: 'Recruiter',
  hiring_manager: 'Hiring Manager',
  candidate: 'Candidate',
};

export const USER_STATUSES = ['active', 'suspended', 'deactivated'];

export const APPLICATION_STAGES = [
  'Applied',
  'Screening',
  'Shortlisted',
  'Interview',
  'Offer',
  'Hired',
  'Rejected',
];

export const STAGE_TRANSITIONS = {
  Applied: ['Screening', 'Rejected'],
  Screening: ['Shortlisted', 'Rejected'],
  Shortlisted: ['Interview', 'Rejected'],
  Interview: ['Offer', 'Rejected'],
  Offer: ['Hired', 'Rejected'],
  Hired: [],
  Rejected: [],
};

export const STAGE_COLORS = {
  Applied: 'bg-slate-100 text-slate-700 border-slate-200',
  Screening: 'bg-blue-50 text-blue-700 border-blue-200',
  Shortlisted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Interview: 'bg-purple-50 text-purple-700 border-purple-200',
  Offer: 'bg-amber-50 text-amber-700 border-amber-200',
  Hired: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const JOB_STATUSES = ['draft', 'published', 'closed', 'archived'];

export const WORK_MODES = [
  { value: 'onsite', label: 'On-site' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
];

export const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
  { value: 'temporary', label: 'Temporary' },
];

export const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry Level' },
  { value: 'mid', label: 'Mid Level' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead' },
  { value: 'executive', label: 'Executive' },
];

export const INTERVIEW_TYPES = [
  { value: 'phone', label: 'Phone Screen' },
  { value: 'video', label: 'Video Call' },
  { value: 'onsite', label: 'On-site' },
  { value: 'technical', label: 'Technical' },
  { value: 'panel', label: 'Panel' },
  { value: 'final', label: 'Final Round' },
];

export const INTERVIEW_STATUSES = ['scheduled', 'rescheduled', 'completed', 'cancelled', 'no_show'];

export const FEEDBACK_RECOMMENDATIONS = [
  { value: 'strong_hire', label: 'Strong Hire' },
  { value: 'hire', label: 'Hire' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'no_hire', label: 'No Hire' },
  { value: 'strong_no_hire', label: 'Strong No Hire' },
];

export const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export const AI_DISCLAIMER =
  'AI output is strictly advisory and must not be used to make automated hiring or rejection decisions.';

export const formatLabel = (value) => {
  if (!value) return '—';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

export const formatCurrency = (min, max, currency = 'USD') => {
  if (min == null && max == null) return null;
  const fmt = (n) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
      }).format(n);
    } catch {
      return `${currency} ${n}`;
    }
  };
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`;
  if (min != null) return `From ${fmt(min)}`;
  return `Up to ${fmt(max)}`;
};
