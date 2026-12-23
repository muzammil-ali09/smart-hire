import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/apiResponse.js';
import {
  applyToJob,
  listMyApplications,
  getMyApplicationById,
  withdrawApplication,
  listStaffApplications,
  getStaffApplicationById,
  transitionApplicationStage,
  assignRecruiter,
} from './applications.service.js';

export const postApplication = asyncHandler(async (req, res) => {
  const application = await applyToJob({ payload: req.body, req });
  return sendSuccess(res, { application }, 201);
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const { items, meta } = await listMyApplications(
    req.user.id,
    req.validatedQuery || req.query
  );
  return sendPaginated(res, items, meta);
});

export const getMyApplication = asyncHandler(async (req, res) => {
  const application = await getMyApplicationById(req.user.id, req.params.id);
  return sendSuccess(res, { application });
});

export const postWithdrawApplication = asyncHandler(async (req, res) => {
  const application = await withdrawApplication({
    applicationId: req.params.id,
    reason: req.body.reason,
    req,
  });
  return sendSuccess(res, { application });
});

export const getApplications = asyncHandler(async (req, res) => {
  const { items, meta } = await listStaffApplications(
    req.validatedQuery || req.query,
    req.user
  );
  return sendPaginated(res, items, meta);
});

export const getApplication = asyncHandler(async (req, res) => {
  const application = await getStaffApplicationById(req.params.id, req.user);
  return sendSuccess(res, { application });
});

export const patchApplicationStage = asyncHandler(async (req, res) => {
  const application = await transitionApplicationStage({
    applicationId: req.params.id,
    newStage: req.body.newStage,
    notes: req.body.notes,
    override: req.body.override,
    req,
  });
  return sendSuccess(res, { application });
});

export const patchAssignRecruiter = asyncHandler(async (req, res) => {
  const application = await assignRecruiter({
    applicationId: req.params.id,
    recruiterId: req.body.recruiterId,
    req,
  });
  return sendSuccess(res, { application });
});
