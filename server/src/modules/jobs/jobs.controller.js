import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/apiResponse.js';
import {
  listPublicJobs,
  getPublicJobByIdOrSlug,
  listInternalJobs,
  getInternalJobById,
  createJob,
  updateJob,
  publishJob,
  closeJob,
  archiveJob,
  deleteDraftJob,
} from './jobs.service.js';

export const getPublicJobs = asyncHandler(async (req, res) => {
  const { items, meta } = await listPublicJobs(req.validatedQuery || req.query);
  return sendPaginated(res, items, meta);
});

export const getPublicJob = asyncHandler(async (req, res) => {
  const job = await getPublicJobByIdOrSlug(req.params.idOrSlug);
  return sendSuccess(res, { job });
});

export const getJobs = asyncHandler(async (req, res) => {
  const { items, meta } = await listInternalJobs(req.validatedQuery || req.query, req.user);
  return sendPaginated(res, items, meta);
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await getInternalJobById(req.params.id, req.user);
  return sendSuccess(res, { job });
});

export const postJob = asyncHandler(async (req, res) => {
  const job = await createJob({ payload: req.body, req });
  return sendSuccess(res, { job }, 201);
});

export const patchJob = asyncHandler(async (req, res) => {
  const job = await updateJob({ jobId: req.params.id, payload: req.body, req });
  return sendSuccess(res, { job });
});

export const postPublishJob = asyncHandler(async (req, res) => {
  const job = await publishJob({ jobId: req.params.id, req });
  return sendSuccess(res, { job });
});

export const postCloseJob = asyncHandler(async (req, res) => {
  const job = await closeJob({ jobId: req.params.id, req });
  return sendSuccess(res, { job });
});

export const postArchiveJob = asyncHandler(async (req, res) => {
  const job = await archiveJob({ jobId: req.params.id, req });
  return sendSuccess(res, { job });
});

export const removeJob = asyncHandler(async (req, res) => {
  const data = await deleteDraftJob({ jobId: req.params.id, req });
  return sendSuccess(res, data);
});
