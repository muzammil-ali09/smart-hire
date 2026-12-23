import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  parseResume,
  confirmParsedResume,
  generateJobMatch,
} from './ai.service.js';

export const postParseResume = asyncHandler(async (req, res) => {
  const data = await parseResume({ payload: req.body, req });
  return sendSuccess(res, data);
});

export const postConfirmResume = asyncHandler(async (req, res) => {
  const data = await confirmParsedResume({ payload: req.body, req });
  return sendSuccess(res, data);
});

export const postJobMatch = asyncHandler(async (req, res) => {
  const data = await generateJobMatch({ payload: req.body, req });
  return sendSuccess(res, data);
});
