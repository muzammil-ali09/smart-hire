export function sendSuccess(res, data, statusCode = 200, meta = undefined) {
  const payload = {
    success: true,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function buildPaginationMeta({ page, limit, total }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function sendPaginated(res, items, { page, limit, total }, statusCode = 200) {
  return sendSuccess(res, items, statusCode, buildPaginationMeta({ page, limit, total }));
}

export function sendError(res, { statusCode = 500, code, message, details, requestId }) {
  const errorObj = {
    code,
    message,
  };
  if (details !== undefined && details !== null) {
    errorObj.details = details;
  }
  if (requestId) {
    errorObj.requestId = requestId;
  }
  return res.status(statusCode).json({
    success: false,
    error: errorObj,
  });
}
