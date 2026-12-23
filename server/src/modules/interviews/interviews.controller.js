import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/apiResponse.js';
import {
  listMyInterviews,
  listStaffInterviews,
  getInterviewById,
  scheduleInterview,
  rescheduleInterview,
  cancelInterview,
  completeInterview,
  submitInterviewFeedback,
} from './interviews.service.js';

export const getMyInterviews = asyncHandler(async (req, res) => {
  const { items, meta } = await listMyInterviews(
    req.user.id,
    req.validatedQuery || req.query
  );
  return sendPaginated(res, items, meta);
});

export const getInterviews = asyncHandler(async (req, res) => {
  const { items, meta } = await listStaffInterviews(
    req.validatedQuery || req.query,
    req.user
  );
  return sendPaginated(res, items, meta);
});

export const getInterview = asyncHandler(async (req, res) => {
  const interview = await getInterviewById(req.params.id, req.user);
  return sendSuccess(res, { interview });
});

export const postInterview = asyncHandler(async (req, res) => {
  const interview = await scheduleInterview({ payload: req.body, req });
  return sendSuccess(res, { interview }, 201);
});

export const patchRescheduleInterview = asyncHandler(async (req, res) => {
  const interview = await rescheduleInterview({
    interviewId: req.params.id,
    payload: req.body,
  });
  return sendSuccess(res, { interview });
});

export const postCancelInterview = asyncHandler(async (req, res) => {
  const interview = await cancelInterview({
    interviewId: req.params.id,
    reason: req.body.reason,
  });
  return sendSuccess(res, { interview });
});

export const postCompleteInterview = asyncHandler(async (req, res) => {
  const interview = await completeInterview({
    interviewId: req.params.id,
    user: req.user,
  });
  return sendSuccess(res, { interview });
});

export const postFeedback = asyncHandler(async (req, res) => {
  const interview = await submitInterviewFeedback({
    interviewId: req.params.id,
    payload: req.body,
    user: req.user,
  });
  return sendSuccess(res, { interview }, 201);
});
