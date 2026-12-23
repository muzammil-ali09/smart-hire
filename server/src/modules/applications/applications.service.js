import { Application } from './application.model.js';
import { Job } from '../jobs/job.model.js';
import { CandidateProfile } from '../candidates/candidateProfile.model.js';
import { User } from '../users/user.model.js';
import { auditService } from '../audit/audit.service.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { AppError } from '../../utils/AppError.js';
import {
  ADMIN_OVERRIDE_FROM_REJECTED_TARGETS,
  ERROR_CODES,
  HIRING_MANAGER_ALLOWED_STAGES,
  JOB_STATUSES,
  NOTIFICATION_TYPES,
  ROLES,
  STAGES,
  STAGE_TRANSITIONS,
  USER_STATUSES,
} from '../../utils/constants.js';
import { parsePagination, parseSort } from '../../utils/pagination.js';

const SORT_FIELDS = {
  appliedAt: 'appliedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  stage: 'stage',
};

function mapUserSummary(u) {
  if (!u) return null;
  if (typeof u === 'object' && u._id) {
    return {
      id: String(u._id),
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      role: u.role,
    };
  }
  return String(u);
}

function mapJobSummary(j) {
  if (!j) return null;
  if (typeof j === 'object' && j._id) {
    return {
      id: String(j._id),
      title: j.title,
      slug: j.slug,
      department: j.department,
      location: j.location,
      workMode: j.workMode,
      employmentType: j.employmentType,
      status: j.status,
    };
  }
  return String(j);
}

export function serializeApplication(doc, { candidateView = false } = {}) {
  const history = Array.isArray(doc.statusHistory)
    ? doc.statusHistory.map((h) => ({
        actorId: String(h.actorId),
        actorRole: h.actorRole,
        previousStage: h.previousStage,
        newStage: h.newStage,
        notes: candidateView ? '' : h.notes || '',
        timestamp: h.timestamp,
      }))
    : [];

  const result = {
    id: String(doc._id),
    jobId: doc.jobId?._id ? String(doc.jobId._id) : String(doc.jobId),
    job: doc.jobId?._id ? mapJobSummary(doc.jobId) : null,
    candidateId: doc.candidateId?._id ? String(doc.candidateId._id) : String(doc.candidateId),
    candidate: doc.candidateId?._id ? mapUserSummary(doc.candidateId) : null,
    candidateProfileId: String(doc.candidateProfileId),
    stage: doc.stage,
    isActive: doc.isActive,
    withdrawnAt: doc.withdrawnAt || null,
    withdrawalReason: doc.withdrawalReason || '',
    coverLetter: doc.coverLetter || '',
    cvSnapshot: doc.cvSnapshot
      ? {
          fileKey: doc.cvSnapshot.fileKey,
          originalName: doc.cvSnapshot.originalName,
          mimeType: doc.cvSnapshot.mimeType,
          sizeBytes: doc.cvSnapshot.sizeBytes,
          uploadedAt: doc.cvSnapshot.uploadedAt,
        }
      : null,
    statusHistory: history,
    appliedAt: doc.appliedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (!candidateView) {
    result.assignedRecruiterId = doc.assignedRecruiterId?._id
      ? String(doc.assignedRecruiterId._id)
      : doc.assignedRecruiterId
        ? String(doc.assignedRecruiterId)
        : null;
    result.assignedRecruiter = doc.assignedRecruiterId?._id
      ? mapUserSummary(doc.assignedRecruiterId)
      : null;
    result.parsedResumeSnapshot = doc.parsedResumeSnapshot || null;
    result.aiMatchSummary = doc.aiMatchSummary || null;
  }

  return result;
}

export function userCanAccessApplication(user, application, job) {
  if (!user || !application) return false;
  if (user.role === ROLES.ADMIN || user.role === ROLES.HR_MANAGER) return true;
  if (user.role === ROLES.CANDIDATE) {
    return String(application.candidateId?._id || application.candidateId) === String(user.id);
  }
  const userId = String(user.id);
  const assignedRecruiterId = String(
    application.assignedRecruiterId?._id || application.assignedRecruiterId || ''
  );
  if (user.role === ROLES.RECRUITER) {
    if (assignedRecruiterId === userId) return true;
    if (job) {
      return (
        String(job.createdBy) === userId ||
        (job.assignedRecruiters || []).some((r) => String(r) === userId)
      );
    }
    return false;
  }
  if (user.role === ROLES.HIRING_MANAGER && job) {
    return (
      String(job.createdBy) === userId ||
      String(job.hiringManagerId) === userId
    );
  }
  return false;
}

export async function applyToJob({ payload, req }) {
  const job = await Job.findById(payload.jobId).lean();
  if (!job || job.status !== JOB_STATUSES.PUBLISHED) {
    throw AppError.badRequest(
      'This job is not open for applications.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  const profile = await CandidateProfile.findOne({ userId: req.user.id }).lean();
  if (!profile || !profile.cv?.fileKey) {
    throw AppError.badRequest(
      'Please upload your CV in your profile before applying.',
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  const existingActive = await Application.findOne({
    jobId: job._id,
    candidateId: req.user.id,
    isActive: true,
  }).lean();

  if (existingActive) {
    throw AppError.conflict(
      'You have already applied to this job.',
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  const defaultRecruiter =
    Array.isArray(job.assignedRecruiters) && job.assignedRecruiters.length > 0
      ? job.assignedRecruiters[0]
      : null;

  const application = await Application.create({
    jobId: job._id,
    candidateId: req.user.id,
    candidateProfileId: profile._id,
    assignedRecruiterId: defaultRecruiter,
    stage: STAGES.APPLIED,
    isActive: true,
    coverLetter: payload.coverLetter || '',
    cvSnapshot: {
      fileKey: profile.cv.fileKey,
      originalName: profile.cv.originalName,
      mimeType: profile.cv.mimeType,
      sizeBytes: profile.cv.sizeBytes,
      uploadedAt: profile.cv.uploadedAt,
    },
    parsedResumeSnapshot:
      profile.parsedResume?.status === 'confirmed' ? profile.parsedResume.data : null,
    statusHistory: [
      {
        actorId: req.user.id,
        actorRole: req.user.role,
        previousStage: null,
        newStage: STAGES.APPLIED,
        notes: 'Application submitted',
        timestamp: new Date(),
      },
    ],
    appliedAt: new Date(),
  });

  const recipients = new Set();
  if (defaultRecruiter) recipients.add(String(defaultRecruiter));
  if (job.hiringManagerId) recipients.add(String(job.hiringManagerId));
  if (job.createdBy) recipients.add(String(job.createdBy));

  await notificationsService.createManyNotifications(
    Array.from(recipients).map((recipientId) => ({
      recipientId,
      type: NOTIFICATION_TYPES.APPLICATION_RECEIVED,
      title: `New application for ${job.title}`,
      message: `${req.user.firstName} ${req.user.lastName} applied for ${job.title}.`,
      entityType: 'application',
      entityId: application._id,
    }))
  );

  const populated = await Application.findById(application._id)
    .populate('jobId', 'title slug department location workMode employmentType status')
    .lean();

  return serializeApplication(populated, { candidateView: true });
}

export async function listMyApplications(candidateId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { candidateId };
  if (query.stage) filter.stage = query.stage;

  const [docs, total] = await Promise.all([
    Application.find(filter)
      .populate('jobId', 'title slug department location workMode employmentType status')
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    items: docs.map((d) => serializeApplication(d, { candidateView: true })),
    meta: { page, limit, total },
  };
}

export async function getMyApplicationById(candidateId, applicationId) {
  const doc = await Application.findOne({ _id: applicationId, candidateId })
    .populate('jobId', 'title slug department location workMode employmentType status')
    .lean();

  if (!doc) {
    throw AppError.notFound('Application not found');
  }

  return serializeApplication(doc, { candidateView: true });
}

export async function withdrawApplication({ applicationId, reason = '', req }) {
  const application = await Application.findOne({
    _id: applicationId,
    candidateId: req.user.id,
  });

  if (!application) {
    throw AppError.notFound('Application not found');
  }

  if (!application.isActive) {
    throw AppError.badRequest(
      'This application has already been withdrawn.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  if (application.stage === STAGES.HIRED) {
    throw AppError.badRequest(
      'Cannot withdraw an application that is already Hired.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  const prevStage = application.stage;
  application.isActive = false;
  application.withdrawnAt = new Date();
  application.withdrawalReason = reason;
  application.statusHistory.push({
    actorId: req.user.id,
    actorRole: req.user.role,
    previousStage: prevStage,
    newStage: prevStage,
    notes: reason ? `Withdrawn by candidate: ${reason}` : 'Withdrawn by candidate',
    timestamp: new Date(),
  });
  await application.save();

  if (application.assignedRecruiterId) {
    await notificationsService.createNotification({
      recipientId: application.assignedRecruiterId,
      type: NOTIFICATION_TYPES.APPLICATION_WITHDRAWN,
      title: 'Application withdrawn',
      message: `${req.user.firstName} ${req.user.lastName} withdrew their application.`,
      entityType: 'application',
      entityId: application._id,
    });
  }

  const populated = await Application.findById(application._id)
    .populate('jobId', 'title slug department location workMode employmentType status')
    .lean();

  return serializeApplication(populated, { candidateView: true });
}

export async function listStaffApplications(query = {}, user) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};

  if (!query.includeWithdrawn) {
    filter.isActive = true;
  }
  if (query.jobId) filter.jobId = query.jobId;
  if (query.stage) filter.stage = query.stage;
  if (query.assignedRecruiterId) filter.assignedRecruiterId = query.assignedRecruiterId;

  if (query.dateFrom || query.dateTo) {
    filter.appliedAt = {};
    if (query.dateFrom) filter.appliedAt.$gte = new Date(query.dateFrom);
    if (query.dateTo) filter.appliedAt.$lte = new Date(query.dateTo);
  }

  if (user.role === ROLES.HIRING_MANAGER) {
    const hmJobs = await Job.find({
      $or: [{ createdBy: user.id }, { hiringManagerId: user.id }],
    })
      .select('_id')
      .lean();
    const hmJobIds = hmJobs.map((j) => j._id);
    if (query.jobId) {
      if (!hmJobIds.some((id) => String(id) === query.jobId)) {
        return { items: [], meta: { page, limit, total: 0 } };
      }
    } else {
      filter.jobId = { $in: hmJobIds };
    }
  } else if (user.role === ROLES.RECRUITER) {
    const recruiterJobs = await Job.find({
      $or: [{ createdBy: user.id }, { assignedRecruiters: user.id }],
    })
      .select('_id')
      .lean();
    const recruiterJobIds = recruiterJobs.map((j) => j._id);
    filter.$or = [
      { assignedRecruiterId: user.id },
      { jobId: { $in: recruiterJobIds } },
    ];
  }

  if (query.q) {
    const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingUsers = await User.find({
      role: ROLES.CANDIDATE,
      $or: [{ firstName: regex }, { lastName: regex }, { email: regex }],
    })
      .select('_id')
      .lean();
    filter.candidateId = { $in: matchingUsers.map((u) => u._id) };
  }

  const sort = parseSort(query.sort, SORT_FIELDS, { appliedAt: -1 });

  const [docs, total] = await Promise.all([
    Application.find(filter)
      .populate('jobId', 'title slug department location workMode employmentType status')
      .populate('candidateId', 'firstName lastName email role')
      .populate('assignedRecruiterId', 'firstName lastName email role')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    items: docs.map((d) => serializeApplication(d, { candidateView: false })),
    meta: { page, limit, total },
  };
}

export async function getStaffApplicationById(applicationId, user) {
  const doc = await Application.findById(applicationId)
    .populate('jobId', 'title slug department location workMode employmentType status createdBy hiringManagerId assignedRecruiters')
    .populate('candidateId', 'firstName lastName email role')
    .populate('assignedRecruiterId', 'firstName lastName email role')
    .lean();

  if (!doc) {
    throw AppError.notFound('Application not found');
  }

  if (!userCanAccessApplication(user, doc, doc.jobId)) {
    throw AppError.forbidden('You do not have access to this application.');
  }

  return serializeApplication(doc, { candidateView: false });
}

export async function transitionApplicationStage({
  applicationId,
  newStage,
  notes = '',
  override = false,
  req,
}) {
  const application = await Application.findById(applicationId);
  if (!application) {
    throw AppError.notFound('Application not found');
  }

  if (!application.isActive) {
    throw AppError.badRequest(
      'Cannot transition stage of a withdrawn application.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  const job = await Job.findById(application.jobId)
    .select('title createdBy hiringManagerId assignedRecruiters')
    .lean();

  if (!userCanAccessApplication(req.user, application, job)) {
    throw AppError.forbidden('You do not have permission to update this application.');
  }

  const previousStage = application.stage;
  if (previousStage === newStage) {
    throw AppError.badRequest(
      `Application is already in "${newStage}" stage.`,
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  const canOverride = [ROLES.ADMIN, ROLES.HR_MANAGER].includes(req.user.role);

  if (override && !canOverride) {
    throw AppError.forbidden('Only admins and HR managers can override pipeline transitions.');
  }

  if (req.user.role === ROLES.HIRING_MANAGER && !HIRING_MANAGER_ALLOWED_STAGES.includes(newStage)) {
    throw AppError.forbidden(
      `Hiring managers may only transition applications to ${HIRING_MANAGER_ALLOWED_STAGES.join(', ')}.`
    );
  }

  const allowedNext = STAGE_TRANSITIONS[previousStage] || [];
  const isNormalValid = allowedNext.includes(newStage);

  let isOverrideUsed = false;
  if (!isNormalValid) {
    if (!override || !canOverride) {
      throw AppError.badRequest(
        `Invalid stage transition from "${previousStage}" to "${newStage}".`,
        ERROR_CODES.INVALID_STATE_TRANSITION
      );
    }
    if (
      previousStage === STAGES.REJECTED &&
      !ADMIN_OVERRIDE_FROM_REJECTED_TARGETS.includes(newStage)
    ) {
      throw AppError.badRequest(
        `Rejected applications may only be overridden to ${ADMIN_OVERRIDE_FROM_REJECTED_TARGETS.join(' or ')}.`,
        ERROR_CODES.INVALID_STATE_TRANSITION
      );
    }
    if (!notes || notes.trim().length < 3) {
      throw AppError.badRequest(
        'Notes are required when overriding a pipeline stage transition.',
        ERROR_CODES.VALIDATION_ERROR
      );
    }
    isOverrideUsed = true;
  }

  application.stage = newStage;
  application.statusHistory.push({
    actorId: req.user.id,
    actorRole: req.user.role,
    previousStage,
    newStage,
    notes: notes.trim(),
    timestamp: new Date(),
  });
  await application.save();

  await auditService.log({
    req,
    action: isOverrideUsed ? 'application.stage_overridden' : 'application.stage_changed',
    resourceType: 'application',
    resourceId: String(application._id),
    metadata: { previousStage, newStage, override: isOverrideUsed },
  });

  await notificationsService.createNotification({
    recipientId: application.candidateId,
    type: NOTIFICATION_TYPES.APPLICATION_STAGE_CHANGED,
    title: `Application update: ${job?.title || 'Job'}`,
    message: `Your application status moved to "${newStage}".`,
    entityType: 'application',
    entityId: application._id,
  });

  const populated = await Application.findById(application._id)
    .populate('jobId', 'title slug department location workMode employmentType status')
    .populate('candidateId', 'firstName lastName email role')
    .populate('assignedRecruiterId', 'firstName lastName email role')
    .lean();

  return serializeApplication(populated, { candidateView: false });
}

export async function assignRecruiter({ applicationId, recruiterId, req }) {
  const application = await Application.findById(applicationId);
  if (!application) {
    throw AppError.notFound('Application not found');
  }

  const recruiter = await User.findById(recruiterId).lean();
  if (
    !recruiter ||
    recruiter.status !== USER_STATUSES.ACTIVE ||
    ![ROLES.RECRUITER, ROLES.HR_MANAGER].includes(recruiter.role)
  ) {
    throw AppError.badRequest(
      'Assigned user must be an active recruiter or HR manager.',
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  application.assignedRecruiterId = recruiter._id;
  await application.save();

  await notificationsService.createNotification({
    recipientId: recruiter._id,
    type: NOTIFICATION_TYPES.RECRUITER_ASSIGNED,
    title: 'New application assigned',
    message: 'An application has been assigned to you for review.',
    entityType: 'application',
    entityId: application._id,
  });

  const populated = await Application.findById(application._id)
    .populate('jobId', 'title slug department location workMode employmentType status')
    .populate('candidateId', 'firstName lastName email role')
    .populate('assignedRecruiterId', 'firstName lastName email role')
    .lean();

  return serializeApplication(populated, { candidateView: false });
}
