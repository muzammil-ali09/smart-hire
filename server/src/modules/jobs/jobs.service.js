import crypto from 'node:crypto';
import mongoose from 'mongoose';
import slugify from 'slugify';
import { Job } from './job.model.js';
import { Application } from '../applications/application.model.js';
import { auditService } from '../audit/audit.service.js';
import { AppError } from '../../utils/AppError.js';
import { ERROR_CODES, JOB_STATUSES, ROLES } from '../../utils/constants.js';
import { USER_ERROR_MESSAGES } from '../../utils/userErrorMessages.js';
import { parsePagination, parseSort } from '../../utils/pagination.js';

const SORT_FIELDS = {
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  publishedAt: 'publishedAt',
  title: 'title',
  department: 'department',
  deadline: 'applicationDeadline',
};

function buildUniqueSlug(title) {
  const base = slugify(title, { lower: true, strict: true, trim: true }).slice(0, 80) || 'job';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

function normalizeSkills(skills = []) {
  const seen = new Set();
  const out = [];
  for (const s of skills) {
    const trimmed = String(s).trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}

export function serializeJob(doc, { publicView = false } = {}) {
  const salaryRange = doc.salaryRange || null;
  const exposeSalary = !publicView || Boolean(salaryRange?.isPublic);

  const base = {
    id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    department: doc.department,
    location: doc.location,
    workMode: doc.workMode,
    employmentType: doc.employmentType,
    experienceLevel: doc.experienceLevel,
    description: doc.description,
    requirements: doc.requirements || [],
    skills: doc.skills || [],
    salaryRange: exposeSalary && salaryRange
      ? {
          min: salaryRange.min ?? null,
          max: salaryRange.max ?? null,
          currency: salaryRange.currency || 'USD',
          isPublic: Boolean(salaryRange.isPublic),
        }
      : null,
    status: doc.status,
    publishedAt: doc.publishedAt || null,
    applicationDeadline: doc.applicationDeadline || null,
    openings: doc.openings ?? 1,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (!publicView) {
    base.closedAt = doc.closedAt || null;
    base.archivedAt = doc.archivedAt || null;
    base.createdBy = doc.createdBy
      ? typeof doc.createdBy === 'object' && doc.createdBy._id
        ? {
            id: String(doc.createdBy._id),
            firstName: doc.createdBy.firstName,
            lastName: doc.createdBy.lastName,
            email: doc.createdBy.email,
          }
        : String(doc.createdBy)
      : null;
    base.hiringManagerId = doc.hiringManagerId
      ? typeof doc.hiringManagerId === 'object' && doc.hiringManagerId._id
        ? {
            id: String(doc.hiringManagerId._id),
            firstName: doc.hiringManagerId.firstName,
            lastName: doc.hiringManagerId.lastName,
            email: doc.hiringManagerId.email,
          }
        : String(doc.hiringManagerId)
      : null;
    base.assignedRecruiters = Array.isArray(doc.assignedRecruiters)
      ? doc.assignedRecruiters.map((r) =>
          typeof r === 'object' && r._id
            ? {
                id: String(r._id),
                firstName: r.firstName,
                lastName: r.lastName,
                email: r.email,
              }
            : String(r)
        )
      : [];
  }

  return base;
}

export function userCanAccessJob(user, job) {
  if (!user || !job) return false;
  if (user.role === ROLES.ADMIN || user.role === ROLES.HR_MANAGER) return true;
  const userId = String(user.id);
  const createdById = String(job.createdBy?._id || job.createdBy || '');
  const hmId = String(job.hiringManagerId?._id || job.hiringManagerId || '');
  const assignedIds = (job.assignedRecruiters || []).map((r) => String(r._id || r));

  if (user.role === ROLES.RECRUITER) {
    return createdById === userId || assignedIds.includes(userId);
  }
  if (user.role === ROLES.HIRING_MANAGER) {
    return createdById === userId || hmId === userId;
  }
  return false;
}

export async function listPublicJobs(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 12, maxLimit: 50 });
  const filter = { status: JOB_STATUSES.PUBLISHED };

  if (query.q) {
    filter.$text = { $search: query.q };
  }
  if (query.department) {
    filter.department = new RegExp(`^${query.department.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }
  if (query.location) {
    filter.location = new RegExp(query.location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
  if (query.workMode) filter.workMode = query.workMode;
  if (query.employmentType) filter.employmentType = query.employmentType;
  if (query.experienceLevel) filter.experienceLevel = query.experienceLevel;

  const sort = query.q && !query.sort
    ? { score: { $meta: 'textScore' }, publishedAt: -1 }
    : parseSort(query.sort, SORT_FIELDS, { publishedAt: -1 });

  const [docs, total] = await Promise.all([
    Job.find(filter, query.q ? { score: { $meta: 'textScore' } } : undefined)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);

  return {
    items: docs.map((d) => serializeJob(d, { publicView: true })),
    meta: { page, limit, total },
  };
}

export async function getPublicJobByIdOrSlug(idOrSlug) {
  const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug) && /^[0-9a-fA-F]{24}$/.test(idOrSlug);
  const query = isObjectId
    ? { _id: idOrSlug, status: JOB_STATUSES.PUBLISHED }
    : { slug: idOrSlug, status: JOB_STATUSES.PUBLISHED };

  const doc = await Job.findOne(query).lean();
  if (!doc) {
    throw AppError.notFound('Published job not found');
  }
  return serializeJob(doc, { publicView: true });
}

export async function listInternalJobs(query = {}, user) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};

  if (user.role === ROLES.HIRING_MANAGER) {
    filter.$or = [{ createdBy: user.id }, { hiringManagerId: user.id }];
  } else if (user.role === ROLES.RECRUITER && query.ownerOnly) {
    filter.$or = [{ createdBy: user.id }, { assignedRecruiters: user.id }];
  }

  if (query.q) {
    filter.$text = { $search: query.q };
  }
  if (query.status) filter.status = query.status;
  if (query.department) {
    filter.department = new RegExp(`^${query.department.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }
  if (query.employmentType) filter.employmentType = query.employmentType;

  const sort = parseSort(query.sort, SORT_FIELDS, { createdAt: -1 });

  const [docs, total] = await Promise.all([
    Job.find(filter)
      .populate('createdBy', 'firstName lastName email')
      .populate('hiringManagerId', 'firstName lastName email')
      .populate('assignedRecruiters', 'firstName lastName email')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);

  return {
    items: docs.map((d) => serializeJob(d, { publicView: false })),
    meta: { page, limit, total },
  };
}

export async function getInternalJobById(jobId, user) {
  const doc = await Job.findById(jobId)
    .populate('createdBy', 'firstName lastName email')
    .populate('hiringManagerId', 'firstName lastName email')
    .populate('assignedRecruiters', 'firstName lastName email')
    .lean();

  if (!doc) {
    throw AppError.notFound('Job not found');
  }

  if (user.role === ROLES.HIRING_MANAGER && !userCanAccessJob(user, doc)) {
    throw AppError.forbidden(USER_ERROR_MESSAGES.FORBIDDEN);
  }

  return serializeJob(doc, { publicView: false });
}

export async function createJob({ payload, req }) {
  const assignedRecruiters = Array.isArray(payload.assignedRecruiters)
    ? [...new Set(payload.assignedRecruiters)]
    : [];

  if (req.user.role === ROLES.RECRUITER && !assignedRecruiters.includes(req.user.id)) {
    assignedRecruiters.push(req.user.id);
  }

  const job = await Job.create({
    ...payload,
    slug: buildUniqueSlug(payload.title),
    skills: normalizeSkills(payload.skills),
    status: JOB_STATUSES.DRAFT,
    applicationDeadline: payload.applicationDeadline
      ? new Date(payload.applicationDeadline)
      : null,
    createdBy: req.user.id,
    assignedRecruiters,
  });

  await auditService.log({
    req,
    action: 'job.created',
    resourceType: 'job',
    resourceId: String(job._id),
    metadata: { title: job.title, department: job.department },
  });

  return serializeJob(job, { publicView: false });
}

export async function updateJob({ jobId, payload, req }) {
  const job = await Job.findById(jobId);
  if (!job) {
    throw AppError.notFound('Job not found');
  }

  if (req.user.role === ROLES.RECRUITER && !userCanAccessJob(req.user, job)) {
    throw AppError.forbidden('You can only edit jobs you created or are assigned to.');
  }

  const allowedUpdates = { ...payload };
  delete allowedUpdates.status;

  if (allowedUpdates.skills) {
    allowedUpdates.skills = normalizeSkills(allowedUpdates.skills);
  }
  if (allowedUpdates.applicationDeadline !== undefined) {
    allowedUpdates.applicationDeadline = allowedUpdates.applicationDeadline
      ? new Date(allowedUpdates.applicationDeadline)
      : null;
  }

  Object.assign(job, allowedUpdates);
  await job.save();

  return serializeJob(job, { publicView: false });
}

export async function publishJob({ jobId, req }) {
  const job = await Job.findById(jobId);
  if (!job) {
    throw AppError.notFound('Job not found');
  }

  if (req.user.role === ROLES.RECRUITER && !userCanAccessJob(req.user, job)) {
    throw AppError.forbidden('You can only publish jobs you created or are assigned to.');
  }

  if (![JOB_STATUSES.DRAFT, JOB_STATUSES.CLOSED].includes(job.status)) {
    throw AppError.badRequest(
      `Cannot publish a job with status "${job.status}".`,
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  job.status = JOB_STATUSES.PUBLISHED;
  job.publishedAt = new Date();
  job.closedAt = null;
  await job.save();

  await auditService.log({
    req,
    action: 'job.published',
    resourceType: 'job',
    resourceId: String(job._id),
    metadata: { title: job.title },
  });

  return serializeJob(job, { publicView: false });
}

export async function closeJob({ jobId, req }) {
  const job = await Job.findById(jobId);
  if (!job) {
    throw AppError.notFound('Job not found');
  }

  if (req.user.role === ROLES.RECRUITER && !userCanAccessJob(req.user, job)) {
    throw AppError.forbidden('You can only close jobs you created or are assigned to.');
  }

  if (job.status !== JOB_STATUSES.PUBLISHED) {
    throw AppError.badRequest(
      'Only published jobs can be closed.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  job.status = JOB_STATUSES.CLOSED;
  job.closedAt = new Date();
  await job.save();

  await auditService.log({
    req,
    action: 'job.closed',
    resourceType: 'job',
    resourceId: String(job._id),
    metadata: { title: job.title },
  });

  return serializeJob(job, { publicView: false });
}

export async function archiveJob({ jobId, req }) {
  const job = await Job.findById(jobId);
  if (!job) {
    throw AppError.notFound('Job not found');
  }

  job.status = JOB_STATUSES.ARCHIVED;
  job.archivedAt = new Date();
  await job.save();

  await auditService.log({
    req,
    action: 'job.archived',
    resourceType: 'job',
    resourceId: String(job._id),
    metadata: { title: job.title },
  });

  return serializeJob(job, { publicView: false });
}

export async function deleteDraftJob({ jobId, req }) {
  const job = await Job.findById(jobId);
  if (!job) {
    throw AppError.notFound('Job not found');
  }

  if (job.status !== JOB_STATUSES.DRAFT) {
    throw AppError.badRequest(
      'Only draft jobs can be permanently deleted. Archive published or closed jobs instead.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  const appCount = await Application.countDocuments({ jobId: job._id });
  if (appCount > 0) {
    throw AppError.badRequest(
      'Cannot delete a job that already has applications. Archive it instead.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  const deleteResult = await Job.deleteOne({ _id: job._id });
  if (deleteResult.deletedCount === 0) {
    throw AppError.notFound(USER_ERROR_MESSAGES.NOT_FOUND);
  }

  await auditService.log({
    req,
    action: 'job.deleted',
    resourceType: 'job',
    resourceId: String(job._id),
    metadata: { title: job.title },
  });

  return { message: 'Job deleted' };
}
