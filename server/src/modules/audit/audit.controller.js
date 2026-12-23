import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated } from '../../utils/apiResponse.js';
import { listAuditLogs } from './audit.service.js';

export const getAuditLogs = asyncHandler(async (req, res) => {
  const { items, meta } = await listAuditLogs(req.validatedQuery || req.query);
  return sendPaginated(res, items, meta);
});
