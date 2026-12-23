import { ROLES, STAFF_ROLES, STAGE_TRANSITIONS } from './constants';

export const isStaff = (role) => STAFF_ROLES.includes(role);
export const isAdmin = (role) => role === ROLES.ADMIN;
export const isCandidate = (role) => role === ROLES.CANDIDATE;

export const canCreateOrEditJobs = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER].includes(role);

export const canArchiveOrDeleteJobs = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER].includes(role);

export const canScheduleInterviews = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER].includes(role);

export const canViewAnalytics = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER].includes(role);

export const canViewUsers = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER].includes(role);

export const canManageUsers = (role) => role === ROLES.ADMIN;

export const canManageInvitations = (role) => role === ROLES.ADMIN;

export const canViewAuditLogs = (role) => role === ROLES.ADMIN;

export const canAssignRecruiter = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER].includes(role);

export const canOverrideStage = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER].includes(role);

export const canRunAiParse = (role) =>
  [ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER, ROLES.CANDIDATE].includes(role);

export const canRunAiMatch = (role) => isStaff(role);

export const getAllowedNextStages = (currentStage, role) => {
  const normal = STAGE_TRANSITIONS[currentStage] || [];
  if (role === ROLES.HIRING_MANAGER) {
    return normal.filter((s) => ['Interview', 'Offer', 'Rejected'].includes(s));
  }
  return normal;
};

export const getDashboardHome = (role) => {
  if (!role) return '/login';
  if (role === ROLES.CANDIDATE) return '/candidate/dashboard';
  return '/staff/dashboard';
};
