import { ZodError } from 'zod';
import multer from 'multer';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../services/logger.service.js';
import { sendError } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';

export function errorHandler(err, req, res, _next) {
  const requestId = req.id;

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ err, requestId, path: req.originalUrl }, 'Operational server error');
    }
    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
      requestId,
    });
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Request validation failed',
      details,
      requestId,
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, {
        statusCode: 413,
        code: ERROR_CODES.FILE_TOO_LARGE,
        message: `File exceeds the maximum allowed size of ${env.CV_MAX_SIZE_MB} MB.`,
        requestId,
      });
    }
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.INVALID_FILE,
      message: err.message || 'File upload error',
      requestId,
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Database validation failed',
      details,
      requestId,
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: `Invalid identifier for field "${err.path}"`,
      requestId,
    });
  }

  if (err && err.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || {});
    return sendError(res, {
      statusCode: 409,
      code: ERROR_CODES.DUPLICATE_RESOURCE,
      message: `A record with this ${duplicateFields.join(', ') || 'value'} already exists.`,
      requestId,
    });
  }

  if (err && err.statusCode === 403 && err.message === 'Origin not allowed by CORS') {
    return sendError(res, {
      statusCode: 403,
      code: ERROR_CODES.FORBIDDEN,
      message: 'Origin not allowed by CORS policy',
      requestId,
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Malformed JSON request body',
      requestId,
    });
  }

  logger.error({ err, requestId, path: req.originalUrl, method: req.method }, 'Unhandled error');

  return sendError(res, {
    statusCode: 500,
    code: ERROR_CODES.INTERNAL_ERROR,
    message: env.isProd ? 'An unexpected internal error occurred' : err.message || 'Internal error',
    requestId,
  });
}
