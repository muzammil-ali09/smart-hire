import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  getOrCreateMyProfile,
  updateMyProfile,
  uploadMyCv,
  getMyCvDownloadUrl,
  removeMyCv,
  getAuthorizedCvDownloadUrl,
  getCandidateProfileForStaff,
} from './candidates.service.js';

export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateMyProfile(req.user.id);
  return sendSuccess(res, { profile });
});

export const patchMyProfile = asyncHandler(async (req, res) => {
  const profile = await updateMyProfile(req.user.id, req.body);
  return sendSuccess(res, { profile });
});

export const postMyCv = asyncHandler(async (req, res) => {
  const data = await uploadMyCv({ userId: req.user.id, file: req.file, req });
  return sendSuccess(res, data, 201);
});

export const getMyCvUrl = asyncHandler(async (req, res) => {
  const data = await getMyCvDownloadUrl({ userId: req.user.id, req });
  return sendSuccess(res, data);
});

export const deleteMyCv = asyncHandler(async (req, res) => {
  const data = await removeMyCv({ userId: req.user.id, req });
  return sendSuccess(res, data);
});

export const getCandidateProfile = asyncHandler(async (req, res) => {
  const profile = await getCandidateProfileForStaff({
    candidateId: req.params.candidateId,
    user: req.user,
  });
  return sendSuccess(res, { profile });
});

export const postCvDownloadUrl = asyncHandler(async (req, res) => {
  const data = await getAuthorizedCvDownloadUrl({
    fileKey: req.body.fileKey,
    req,
  });
  return sendSuccess(res, data);
});
