import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { getOverviewAnalytics } from './analytics.service.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await getOverviewAnalytics(req.validatedQuery || req.query);
  return sendSuccess(res, data);
});
