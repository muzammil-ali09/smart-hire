import { Interview } from './interview.model.js';
import { Application } from '../applications/application.model.js';
import { Job } from '../jobs/job.model.js';
import { User } from '../users/user.model.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { AppError } from '../../utils/AppError.js';
import {
  ERROR_CODES,
  INTERVIEW_STATUSES,
  NOTIFICATION_TYPES,
  ROLES,
  STAFF_ROLES,
  USER_STATUSES,
} from '../../utils/constants.js';
import { parsePagination } from '../../utils/pagination.js';

function mapUser(u) {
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

export function serializeInterview(doc, { hideFeedback = false } = {}) {
  const result = {
    id: String(doc._id),
    applicationId: String(doc.applicationId?._id || doc.applicationId),
    jobId: String(doc.jobId?._id || doc.jobId),
    job:
      doc.jobId && typeof doc.jobId === 'object' && doc.jobId._id
        ? {
            id: String(doc.jobId._id),
            title: doc.jobId.title,
            department: doc.jobId.department,
          }
        : null,
    candidateId: String(doc.candidateId?._id || doc.candidateId),
    candidate:
      doc.candidateId && typeof doc.candidateId === 'object' && doc.candidateId._id
        ? mapUser(doc.candidateId)
        : null,
    round: doc.round,
    title: doc.title,
    interviewType: doc.interviewType,
    scheduledStartUtc: doc.scheduledStartUtc,
    scheduledEndUtc: doc.scheduledEndUtc,
    timezone: doc.timezone,
    meetingLinkOrLocation: doc.meetingLinkOrLocation || '',
    notes: hideFeedback ? '' : doc.notes || '',
    status: doc.status,
    interviewers: Array.isArray(doc.interviewers)
      ? doc.interviewers.map((i) => mapUser(i))
      : [],
    interviewerIds: Array.isArray(doc.interviewers)
      ? doc.interviewers.map((i) => (i?._id ? String(i._id) : String(i)))
      : [],
    cancelledReason: doc.cancelledReason || '',
    createdBy: doc.createdBy ? String(doc.createdBy) : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (!hideFeedback) {
    result.feedback = Array.isArray(doc.feedback)
      ? doc.feedback.map((f) => ({
          interviewerId: f.interviewerId?._id
            ? String(f.interviewerId._id)
            : String(f.interviewerId),
          interviewer:
            f.interviewerId && typeof f.interviewerId === 'object' && f.interviewerId._id
              ? mapUser(f.interviewerId)
              : null,
          rating: f.rating,
          recommendation: f.recommendation,
          strengths: f.strengths || '',
          concerns: f.concerns || '',
          technicalScore: f.technicalScore ?? null,
          communicationScore: f.communicationScore ?? null,
          submittedAt: f.submittedAt,
        }))
      : [];
  }

  return result;
}

async function detectInterviewerConflicts({
  interviewerIds,
  scheduledStartUtc,
  scheduledEndUtc,
  excludeInterviewId = null,
}) {
  const filter = {
    status: { $in: [INTERVIEW_STATUSES.SCHEDULED, INTERVIEW_STATUSES.RESCHEDULED] },
    interviewers: { $in: interviewerIds },
    scheduledStartUtc: { $lt: new Date(scheduledEndUtc) },
    scheduledEndUtc: { $gt: new Date(scheduledStartUtc) },
  };
  if (excludeInterviewId) {
    filter._id = { $ne: excludeInterviewId };
  }

  const conflicts = await Interview.find(filter)
    .select('interviewers scheduledStartUtc scheduledEndUtc timezone title')
    .lean();

  if (conflicts.length === 0) return null;

  const requestedSet = new Set(interviewerIds.map(String));
  return conflicts.map((c) => ({
    interviewId: String(c._id),
    title: c.title,
    conflictingInterviewerIds: c.interviewers
      .map(String)
      .filter((id) => requestedSet.has(id)),
    scheduledStartUtc: c.scheduledStartUtc,
    scheduledEndUtc: c.scheduledEndUtc,
    timezone: c.timezone,
  }));
}

export async function listMyInterviews(candidateId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { candidateId };
  if (query.status) filter.status = query.status;

  const [docs, total] = await Promise.all([
    Interview.find(filter)
      .populate('jobId', 'title department')
      .populate('interviewers', 'firstName lastName role')
      .sort({ scheduledStartUtc: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Interview.countDocuments(filter),
  ]);

  return {
    items: docs.map((d) => serializeInterview(d, { hideFeedback: true })),
    meta: { page, limit, total },
  };
}

export async function listStaffInterviews(query = {}, user) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};

  if (query.applicationId) filter.applicationId = query.applicationId;
  if (query.jobId) filter.jobId = query.jobId;
  if (query.interviewerId) filter.interviewers = query.interviewerId;
  if (query.status) filter.status = query.status;

  if (query.dateFrom || query.dateTo) {
    filter.scheduledStartUtc = {};
    if (query.dateFrom) filter.scheduledStartUtc.$gte = new Date(query.dateFrom);
    if (query.dateTo) filter.scheduledStartUtc.$lte = new Date(query.dateTo);
  }

  if (user.role === ROLES.HIRING_MANAGER) {
    const hmJobs = await Job.find({
      $or: [{ createdBy: user.id }, { hiringManagerId: user.id }],
    })
      .select('_id')
      .lean();
    filter.$or = [
      { interviewers: user.id },
      { jobId: { $in: hmJobs.map((j) => j._id) } },
    ];
  }

  const [docs, total] = await Promise.all([
    Interview.find(filter)
      .populate('jobId', 'title department')
      .populate('candidateId', 'firstName lastName email role')
      .populate('interviewers', 'firstName lastName email role')
      .populate('feedback.interviewerId', 'firstName lastName email role')
      .sort({ scheduledStartUtc: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Interview.countDocuments(filter),
  ]);

  return {
    items: docs.map((d) => serializeInterview(d, { hideFeedback: false })),
    meta: { page, limit, total },
  };
}

export async function getInterviewById(interviewId, user) {
  const doc = await Interview.findById(interviewId)
    .populate('jobId', 'title department createdBy hiringManagerId')
    .populate('candidateId', 'firstName lastName email role')
    .populate('interviewers', 'firstName lastName email role')
    .populate('feedback.interviewerId', 'firstName lastName email role')
    .lean();

  if (!doc) {
    throw AppError.notFound('Interview not found');
  }

  if (user.role === ROLES.CANDIDATE) {
    if (String(doc.candidateId?._id || doc.candidateId) !== String(user.id)) {
      throw AppError.forbidden('You do not have access to this interview.');
    }
    return serializeInterview(doc, { hideFeedback: true });
  }

  if (user.role === ROLES.HIRING_MANAGER) {
    const isInterviewer = doc.interviewers.some(
      (i) => String(i._id || i) === String(user.id)
    );
    const isJobOwner =
      doc.jobId &&
      (String(doc.jobId.createdBy) === String(user.id) ||
        String(doc.jobId.hiringManagerId) === String(user.id));
    if (!isInterviewer && !isJobOwner) {
      throw AppError.forbidden('You do not have access to this interview.');
    }
  }

  return serializeInterview(doc, { hideFeedback: false });
}

export async function scheduleInterview({ payload, req }) {
  const application = await Application.findById(payload.applicationId).lean();
  if (!application || !application.isActive) {
    throw AppError.badRequest(
      'Application not found or has been withdrawn.',
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  const uniqueInterviewerIds = [...new Set(payload.interviewerIds)];
  const validInterviewers = await User.find({
    _id: { $in: uniqueInterviewerIds },
    role: { $in: STAFF_ROLES },
    status: USER_STATUSES.ACTIVE,
  })
    .select('_id')
    .lean();

  if (validInterviewers.length !== uniqueInterviewerIds.length) {
    throw AppError.badRequest(
      'One or more assigned interviewers are not active staff members.',
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  const conflicts = await detectInterviewerConflicts({
    interviewerIds: uniqueInterviewerIds,
    scheduledStartUtc: payload.scheduledStartUtc,
    scheduledEndUtc: payload.scheduledEndUtc,
  });

  if (conflicts) {
    throw AppError.conflict(
      'One or more interviewers have a conflicting interview during this time slot.',
      ERROR_CODES.INTERVIEW_CONFLICT,
      conflicts
    );
  }

  const interview = await Interview.create({
    applicationId: application._id,
    jobId: application.jobId,
    candidateId: application.candidateId,
    round: payload.round,
    title: payload.title,
    interviewType: payload.interviewType,
    scheduledStartUtc: new Date(payload.scheduledStartUtc),
    scheduledEndUtc: new Date(payload.scheduledEndUtc),
    timezone: payload.timezone,
    meetingLinkOrLocation: payload.meetingLinkOrLocation || '',
    notes: payload.notes || '',
    status: INTERVIEW_STATUSES.SCHEDULED,
    interviewers: uniqueInterviewerIds,
    createdBy: req.user.id,
  });

  const recipients = [
    String(application.candidateId),
    ...uniqueInterviewerIds,
  ];
  await notificationsService.createManyNotifications(
    recipients.map((recipientId) => ({
      recipientId,
      type: NOTIFICATION_TYPES.INTERVIEW_SCHEDULED,
      title: `Interview scheduled: ${payload.title}`,
      message: `Round ${payload.round} (${payload.interviewType}) has been scheduled.`,
      entityType: 'interview',
      entityId: interview._id,
    }))
  );

  const populated = await Interview.findById(interview._id)
    .populate('jobId', 'title department')
    .populate('candidateId', 'firstName lastName email role')
    .populate('interviewers', 'firstName lastName email role')
    .lean();

  return serializeInterview(populated, { hideFeedback: false });
}

export async function rescheduleInterview({ interviewId, payload }) {
  const interview = await Interview.findById(interviewId);
  if (!interview) {
    throw AppError.notFound('Interview not found');
  }

  if (
    ![INTERVIEW_STATUSES.SCHEDULED, INTERVIEW_STATUSES.RESCHEDULED].includes(
      interview.status
    )
  ) {
    throw AppError.badRequest(
      `Cannot reschedule an interview with status "${interview.status}".`,
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  const conflicts = await detectInterviewerConflicts({
    interviewerIds: interview.interviewers.map(String),
    scheduledStartUtc: payload.scheduledStartUtc,
    scheduledEndUtc: payload.scheduledEndUtc,
    excludeInterviewId: interview._id,
  });

  if (conflicts) {
    throw AppError.conflict(
      'One or more interviewers have a conflicting interview during the new time slot.',
      ERROR_CODES.INTERVIEW_CONFLICT,
      conflicts
    );
  }

  interview.scheduledStartUtc = new Date(payload.scheduledStartUtc);
  interview.scheduledEndUtc = new Date(payload.scheduledEndUtc);
  interview.timezone = payload.timezone;
  if (payload.meetingLinkOrLocation !== undefined) {
    interview.meetingLinkOrLocation = payload.meetingLinkOrLocation;
  }
  if (payload.notes !== undefined) {
    interview.notes = payload.notes;
  }
  interview.status = INTERVIEW_STATUSES.RESCHEDULED;
  await interview.save();

  const recipients = [
    String(interview.candidateId),
    ...interview.interviewers.map(String),
  ];
  await notificationsService.createManyNotifications(
    recipients.map((recipientId) => ({
      recipientId,
      type: NOTIFICATION_TYPES.INTERVIEW_RESCHEDULED,
      title: `Interview rescheduled: ${interview.title}`,
      message: 'Your interview time has been updated. Please check the new schedule.',
      entityType: 'interview',
      entityId: interview._id,
    }))
  );

  const populated = await Interview.findById(interview._id)
    .populate('jobId', 'title department')
    .populate('candidateId', 'firstName lastName email role')
    .populate('interviewers', 'firstName lastName email role')
    .populate('feedback.interviewerId', 'firstName lastName email role')
    .lean();

  return serializeInterview(populated, { hideFeedback: false });
}

export async function cancelInterview({ interviewId, reason = '' }) {
  const interview = await Interview.findById(interviewId);
  if (!interview) {
    throw AppError.notFound('Interview not found');
  }

  if (interview.status === INTERVIEW_STATUSES.CANCELLED) {
    throw AppError.badRequest(
      'Interview is already cancelled.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  if (interview.status === INTERVIEW_STATUSES.COMPLETED) {
    throw AppError.badRequest(
      'Cannot cancel a completed interview.',
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  interview.status = INTERVIEW_STATUSES.CANCELLED;
  interview.cancelledReason = reason;
  await interview.save();

  const recipients = [
    String(interview.candidateId),
    ...interview.interviewers.map(String),
  ];
  await notificationsService.createManyNotifications(
    recipients.map((recipientId) => ({
      recipientId,
      type: NOTIFICATION_TYPES.INTERVIEW_CANCELLED,
      title: `Interview cancelled: ${interview.title}`,
      message: reason ? `Cancelled: ${reason}` : 'The interview has been cancelled.',
      entityType: 'interview',
      entityId: interview._id,
    }))
  );

  const populated = await Interview.findById(interview._id)
    .populate('jobId', 'title department')
    .populate('candidateId', 'firstName lastName email role')
    .populate('interviewers', 'firstName lastName email role')
    .lean();

  return serializeInterview(populated, { hideFeedback: false });
}

export async function completeInterview({ interviewId, user }) {
  const interview = await Interview.findById(interviewId);
  if (!interview) {
    throw AppError.notFound('Interview not found');
  }

  if (user.role === ROLES.HIRING_MANAGER) {
    const isAssigned = interview.interviewers.some(
      (id) => String(id) === String(user.id)
    );
    if (!isAssigned) {
      throw AppError.forbidden(
        'Only assigned hiring managers can mark this interview complete.'
      );
    }
  }

  if (
    ![INTERVIEW_STATUSES.SCHEDULED, INTERVIEW_STATUSES.RESCHEDULED].includes(
      interview.status
    )
  ) {
    throw AppError.badRequest(
      `Cannot mark an interview with status "${interview.status}" as completed.`,
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  interview.status = INTERVIEW_STATUSES.COMPLETED;
  await interview.save();

  const populated = await Interview.findById(interview._id)
    .populate('jobId', 'title department')
    .populate('candidateId', 'firstName lastName email role')
    .populate('interviewers', 'firstName lastName email role')
    .populate('feedback.interviewerId', 'firstName lastName email role')
    .lean();

  return serializeInterview(populated, { hideFeedback: false });
}

export async function submitInterviewFeedback({ interviewId, payload, user }) {
  const interview = await Interview.findById(interviewId);
  if (!interview) {
    throw AppError.notFound('Interview not found');
  }

  const isAssignedInterviewer = interview.interviewers.some(
    (id) => String(id) === String(user.id)
  );
  if (!isAssignedInterviewer) {
    throw AppError.forbidden(
      'Only assigned interviewers may submit feedback for this interview.'
    );
  }

  const existingIndex = interview.feedback.findIndex(
    (entry) => String(entry.interviewerId) === String(user.id)
  );

  const feedbackEntry = {
    interviewerId: user.id,
    rating: payload.rating,
    recommendation: payload.recommendation,
    strengths: payload.strengths || '',
    concerns: payload.concerns || '',
    technicalScore: payload.technicalScore ?? null,
    communicationScore: payload.communicationScore ?? null,
    submittedAt: new Date(),
  };

  if (existingIndex >= 0) {
    interview.feedback[existingIndex] = feedbackEntry;
  } else {
    interview.feedback.push(feedbackEntry);
  }

  await interview.save();

  if (String(interview.createdBy) !== String(user.id)) {
    await notificationsService.createNotification({
      recipientId: interview.createdBy,
      type: NOTIFICATION_TYPES.FEEDBACK_SUBMITTED,
      title: `Interview feedback submitted`,
      message: `${user.firstName} ${user.lastName} submitted feedback for ${interview.title}.`,
      entityType: 'interview',
      entityId: interview._id,
    });
  }

  const populated = await Interview.findById(interview._id)
    .populate('jobId', 'title department')
    .populate('candidateId', 'firstName lastName email role')
    .populate('interviewers', 'firstName lastName email role')
    .populate('feedback.interviewerId', 'firstName lastName email role')
    .lean();

  return serializeInterview(populated, { hideFeedback: false });
}
