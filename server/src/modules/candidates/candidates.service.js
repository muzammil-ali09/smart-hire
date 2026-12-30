import { env } from '../../config/env.js';
import { CandidateProfile } from './candidateProfile.model.js';
import { Application } from '../applications/application.model.js';
import { Job } from '../jobs/job.model.js';
import { auditService } from '../audit/audit.service.js';
import {
  buildCvObjectKey,
  uploadPrivateObject,
  createPresignedDownloadUrl,
} from '../../services/storage.service.js';
import { validateCvBuffer } from '../../utils/fileSignature.js';
import { AppError } from '../../utils/AppError.js';
import { ERROR_CODES, ROLES } from '../../utils/constants.js';
import {
  USER_ERROR_MESSAGES,
  getFileTooLargeMessage,
} from '../../utils/userErrorMessages.js';

export function serializeCandidateProfile(doc) {
  if (!doc) return null;
  const userObj =
    doc.userId && typeof doc.userId === 'object' && doc.userId._id
      ? {
          id: String(doc.userId._id),
          firstName: doc.userId.firstName,
          lastName: doc.userId.lastName,
          email: doc.userId.email,
        }
      : null;

  return {
    id: String(doc._id),
    userId: userObj ? userObj.id : String(doc.userId),
    user: userObj,
    headline: doc.headline || '',
    summary: doc.summary || '',
    phone: doc.phone || '',
    location: doc.location || '',
    linkedinUrl: doc.linkedinUrl || '',
    portfolioUrl: doc.portfolioUrl || '',
    githubUrl: doc.githubUrl || '',
    yearsOfExperience: doc.yearsOfExperience ?? 0,
    skills: doc.skills || [],
    education: doc.education || [],
    experience: doc.experience || [],
    projects: doc.projects || [],
    cv: doc.cv?.fileKey
      ? {
          fileKey: doc.cv.fileKey,
          originalName: doc.cv.originalName,
          mimeType: doc.cv.mimeType,
          sizeBytes: doc.cv.sizeBytes,
          uploadedAt: doc.cv.uploadedAt,
        }
      : null,
    parsedResume: doc.parsedResume
      ? {
          sourceFileKey: doc.parsedResume.sourceFileKey || null,
          status: doc.parsedResume.status || 'none',
          data: doc.parsedResume.data || null,
          confirmedAt: doc.parsedResume.confirmedAt || null,
          updatedAt: doc.parsedResume.updatedAt || null,
        }
      : { status: 'none', data: null },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function getOrCreateMyProfile(userId) {
  let profile = await CandidateProfile.findOne({ userId })
    .populate('userId', 'firstName lastName email')
    .lean();

  if (!profile) {
    const created = await CandidateProfile.create({ userId });
    profile = await CandidateProfile.findById(created._id)
      .populate('userId', 'firstName lastName email')
      .lean();
  }

  return serializeCandidateProfile(profile);
}

export async function updateMyProfile(userId, payload) {
  const profile = await CandidateProfile.findOneAndUpdate(
    { userId },
    { $set: payload },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
    .populate('userId', 'firstName lastName email')
    .lean();

  return serializeCandidateProfile(profile);
}

export async function uploadMyCv({ userId, file, req }) {
  if (!file || !file.buffer) {
    throw AppError.badRequest(
      USER_ERROR_MESSAGES.INVALID_FILE,
      ERROR_CODES.INVALID_FILE
    );
  }

  const validation = validateCvBuffer({
    buffer: file.buffer,
    originalName: file.originalname,
    declaredMimeType: file.mimetype,
    maxSizeBytes: env.cvMaxSizeBytes,
  });

  if (!validation.valid) {
    const isTooLarge = validation.reason === 'FILE_TOO_LARGE';
    const statusCode = isTooLarge ? 413 : 400;
    const code = isTooLarge ? ERROR_CODES.FILE_TOO_LARGE : ERROR_CODES.INVALID_FILE;
    const message = isTooLarge
      ? getFileTooLargeMessage()
      : USER_ERROR_MESSAGES.INVALID_FILE;
    throw new AppError(message, { statusCode, code });
  }

  const fileKey = buildCvObjectKey(userId, validation.ext);
  const uploaded = await uploadPrivateObject({
    key: fileKey,
    buffer: file.buffer,
    contentType: validation.mimeType,
    metadata: {
      ownerId: String(userId),
      originalName: validation.sanitizedName,
    },
  });

  const cv = {
    fileKey: uploaded.key,
    originalName: validation.sanitizedName,
    mimeType: validation.mimeType,
    sizeBytes: uploaded.sizeBytes,
    sha256: uploaded.sha256,
    uploadedAt: new Date(),
  };

  await CandidateProfile.findOneAndUpdate(
    { userId },
    {
      $set: {
        cv,
        parsedResume: {
          sourceFileKey: uploaded.key,
          status: 'none',
          data: null,
          confirmedAt: null,
          confirmedBy: null,
          updatedAt: new Date(),
        },
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await auditService.log({
    req,
    action: 'cv.uploaded',
    resourceType: 'cv',
    resourceId: uploaded.key,
    metadata: {
      originalName: cv.originalName,
      mimeType: cv.mimeType,
      sizeBytes: cv.sizeBytes,
    },
  });

  return {
    cv: {
      fileKey: cv.fileKey,
      originalName: cv.originalName,
      mimeType: cv.mimeType,
      sizeBytes: cv.sizeBytes,
      uploadedAt: cv.uploadedAt,
    },
  };
}

export async function getMyCvDownloadUrl({ userId, req }) {
  const profile = await CandidateProfile.findOne({ userId }).lean();
  if (!profile || !profile.cv?.fileKey) {
    throw AppError.notFound('No CV uploaded yet.');
  }

  const result = await createPresignedDownloadUrl({
    key: profile.cv.fileKey,
    originalName: profile.cv.originalName || 'resume.pdf',
    contentType: profile.cv.mimeType || 'application/pdf',
  });

  await auditService.log({
    req,
    action: 'cv.downloaded',
    resourceType: 'cv',
    resourceId: profile.cv.fileKey,
    metadata: { selfAccess: true },
  });

  return result;
}

export async function removeMyCv({ userId, req }) {
  const profile = await CandidateProfile.findOne({ userId });
  if (!profile || !profile.cv?.fileKey) {
    throw AppError.notFound('No CV uploaded yet.');
  }

  const oldFileKey = profile.cv.fileKey;
  profile.cv = {
    fileKey: null,
    originalName: null,
    mimeType: null,
    sizeBytes: null,
    sha256: null,
    uploadedAt: null,
  };
  await profile.save();

  await auditService.log({
    req,
    action: 'cv.removed',
    resourceType: 'cv',
    resourceId: oldFileKey,
    metadata: { snapshotPreserved: true },
  });

  return { message: 'CV removed' };
}

export async function authorizeCvAccess({ user, fileKey }) {
  // Check current candidate profile
  const profile = await CandidateProfile.findOne({ 'cv.fileKey': fileKey }).lean();
  if (profile) {
    if (String(profile.userId) === String(user.id)) {
      return {
        authorized: true,
        fileKey,
        originalName: profile.cv.originalName,
        mimeType: profile.cv.mimeType,
        ownerUserId: String(profile.userId),
      };
    }

    if (user.role === ROLES.ADMIN || user.role === ROLES.HR_MANAGER) {
      return {
        authorized: true,
        fileKey,
        originalName: profile.cv.originalName,
        mimeType: profile.cv.mimeType,
        ownerUserId: String(profile.userId),
      };
    }

    if (user.role === ROLES.RECRUITER || user.role === ROLES.HIRING_MANAGER) {
      const candidateApps = await Application.find({ candidateId: profile.userId })
        .select('jobId assignedRecruiterId')
        .lean();
      if (candidateApps.length > 0) {
        const jobIds = candidateApps.map((a) => a.jobId);
        const jobs = await Job.find({ _id: { $in: jobIds } })
          .select('createdBy hiringManagerId assignedRecruiters')
          .lean();
        const hasJobAccess = jobs.some((job) => {
          if (user.role === ROLES.RECRUITER) {
            return (
              String(job.createdBy) === String(user.id) ||
              (job.assignedRecruiters || []).some((r) => String(r) === String(user.id))
            );
          }
          return (
            String(job.createdBy) === String(user.id) ||
            String(job.hiringManagerId) === String(user.id)
          );
        });
        const isAssignedRecruiter =
          user.role === ROLES.RECRUITER &&
          candidateApps.some((a) => String(a.assignedRecruiterId) === String(user.id));
        if (hasJobAccess || isAssignedRecruiter) {
          return {
            authorized: true,
            fileKey,
            originalName: profile.cv.originalName,
            mimeType: profile.cv.mimeType,
            ownerUserId: String(profile.userId),
          };
        }
      }
    }

    return { authorized: false, exists: true };
  }

  // Check historical application snapshots
  const app = await Application.findOne({ 'cvSnapshot.fileKey': fileKey })
    .select('candidateId jobId assignedRecruiterId cvSnapshot')
    .lean();
  if (!app) {
    return { authorized: false, exists: false };
  }

  if (
    String(app.candidateId) === String(user.id) ||
    user.role === ROLES.ADMIN ||
    user.role === ROLES.HR_MANAGER
  ) {
    return {
      authorized: true,
      fileKey,
      originalName: app.cvSnapshot.originalName,
      mimeType: app.cvSnapshot.mimeType,
      ownerUserId: String(app.candidateId),
    };
  }

  const job = await Job.findById(app.jobId)
    .select('createdBy hiringManagerId assignedRecruiters')
    .lean();

  if (user.role === ROLES.RECRUITER) {
    const allowed =
      String(app.assignedRecruiterId) === String(user.id) ||
      (job &&
        (String(job.createdBy) === String(user.id) ||
          (job.assignedRecruiters || []).some((r) => String(r) === String(user.id))));
    if (allowed) {
      return {
        authorized: true,
        fileKey,
        originalName: app.cvSnapshot.originalName,
        mimeType: app.cvSnapshot.mimeType,
        ownerUserId: String(app.candidateId),
      };
    }
  }

  if (user.role === ROLES.HIRING_MANAGER && job) {
    const allowed =
      String(job.createdBy) === String(user.id) ||
      String(job.hiringManagerId) === String(user.id);
    if (allowed) {
      return {
        authorized: true,
        fileKey,
        originalName: app.cvSnapshot.originalName,
        mimeType: app.cvSnapshot.mimeType,
        ownerUserId: String(app.candidateId),
      };
    }
  }

  return { authorized: false, exists: true };
}

export async function getAuthorizedCvDownloadUrl({ fileKey, req }) {
  const access = await authorizeCvAccess({ user: req.user, fileKey });
  if (access.exists === false) {
    throw AppError.notFound('CV file not found');
  }
  if (!access.authorized) {
    throw AppError.forbidden(USER_ERROR_MESSAGES.FORBIDDEN);
  }

  const result = await createPresignedDownloadUrl({
    key: access.fileKey,
    originalName: access.originalName || 'resume.pdf',
    contentType: access.mimeType || 'application/pdf',
  });

  await auditService.log({
    req,
    action: 'cv.downloaded',
    resourceType: 'cv',
    resourceId: access.fileKey,
    metadata: { ownerUserId: access.ownerUserId },
  });

  return result;
}

export async function getCandidateProfileForStaff({ candidateId, user }) {
  const profile = await CandidateProfile.findOne({ userId: candidateId })
    .populate('userId', 'firstName lastName email')
    .lean();

  if (!profile) {
    throw AppError.notFound('Candidate profile not found');
  }

  if (user.role === ROLES.ADMIN || user.role === ROLES.HR_MANAGER) {
    return serializeCandidateProfile(profile);
  }

  const apps = await Application.find({ candidateId })
    .select('jobId assignedRecruiterId')
    .lean();

  if (apps.length === 0) {
    throw AppError.forbidden(USER_ERROR_MESSAGES.FORBIDDEN);
  }

  if (
    user.role === ROLES.RECRUITER &&
    apps.some((a) => String(a.assignedRecruiterId) === String(user.id))
  ) {
    return serializeCandidateProfile(profile);
  }

  const jobIds = apps.map((a) => a.jobId);
  const jobs = await Job.find({ _id: { $in: jobIds } })
    .select('createdBy hiringManagerId assignedRecruiters')
    .lean();

  const allowed = jobs.some((job) => {
    if (user.role === ROLES.RECRUITER) {
      return (
        String(job.createdBy) === String(user.id) ||
        (job.assignedRecruiters || []).some((r) => String(r) === String(user.id))
      );
    }
    if (user.role === ROLES.HIRING_MANAGER) {
      return (
        String(job.createdBy) === String(user.id) ||
        String(job.hiringManagerId) === String(user.id)
      );
    }
    return false;
  });

  if (!allowed) {
    throw AppError.forbidden(USER_ERROR_MESSAGES.FORBIDDEN);
  }

  return serializeCandidateProfile(profile);
}
