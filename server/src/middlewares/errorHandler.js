import { ZodError } from 'zod';
import multer from 'multer';
import mongoose from 'mongoose';
import { logger } from '../services/logger.service.js';
import { sendError } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';
import {
  USER_ERROR_MESSAGES,
  getFileTooLargeMessage,
  formatZodIssuesForUser,
  formatMongooseValidationError,
  formatDuplicateKeyMessage,
} from '../utils/userErrorMessages.js';

const AI_ERROR_MESSAGES = Object.freeze({
  [ERROR_CODES.AI_TIMEOUT]: USER_ERROR_MESSAGES.AI_TIMEOUT,
  [ERROR_CODES.AI_QUOTA_EXCEEDED]: USER_ERROR_MESSAGES.AI_QUOTA_EXCEEDED,
  [ERROR_CODES.AI_PROVIDER_ERROR]: USER_ERROR_MESSAGES.AI_PROVIDER_ERROR,
});

export function errorHandler(err, req, res, _next) {
  const requestId = req.id;
  const requestMeta = {
    requestId,
    path: req.originalUrl,
    method: req.method,
  };

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ err, ...requestMeta }, 'Operational server error');
    }

    const aiMessage = AI_ERROR_MESSAGES[err.code];
    if (aiMessage) {
      return sendError(res, {
        statusCode: err.statusCode,
        code: err.code,
        message: aiMessage,
        requestId,
      });
    }

    if (err.statusCode >= 500 || err.code === ERROR_CODES.INTERNAL_ERROR) {
      return sendError(res, {
        statusCode: err.statusCode >= 500 ? err.statusCode : 500,
        code: err.code || ERROR_CODES.INTERNAL_ERROR,
        message: USER_ERROR_MESSAGES.INTERNAL_ERROR,
        requestId,
      });
    }

    if (err.code === ERROR_CODES.REFRESH_TOKEN_INVALID) {
      logger.warn(
        { ...requestMeta, reason: err.message },
        'Refresh token validation failed'
      );
      return sendError(res, {
        statusCode: err.statusCode,
        code: ERROR_CODES.REFRESH_TOKEN_INVALID,
        message: USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
        requestId,
      });
    }

    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message || USER_ERROR_MESSAGES.INTERNAL_ERROR,
      details: err.details,
      requestId,
    });
  }

  if (err instanceof ZodError) {
    const formatted = formatZodIssuesForUser(err.issues);
    logger.warn(
      {
        err,
        ...requestMeta,
        issues: err.issues,
        exposedFieldCount: formatted.details?.length || 0,
      },
      'Zod validation error'
    );
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: formatted.message,
      details: formatted.details,
      requestId,
    });
  }

  if (err instanceof multer.MulterError) {
    logger.warn(
      { err, ...requestMeta, multerCode: err.code },
      'File upload error'
    );
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, {
        statusCode: 413,
        code: ERROR_CODES.FILE_TOO_LARGE,
        message: getFileTooLargeMessage(),
        requestId,
      });
    }
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.INVALID_FILE,
      message: USER_ERROR_MESSAGES.INVALID_FILE,
      requestId,
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const formatted = formatMongooseValidationError(err);
    logger.warn(
      {
        err,
        ...requestMeta,
        exposedFieldCount: formatted.details?.length || 0,
      },
      'Mongoose validation error'
    );
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: formatted.message,
      details: formatted.details,
      requestId,
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    logger.warn(
      { err, ...requestMeta, fieldPath: err.path, castKind: err.kind },
      'Mongoose CastError'
    );
    const isIdCast =
      err.path === '_id' ||
      err.path === 'id' ||
      err.kind === 'ObjectId' ||
      String(err.path || '').endsWith('Id');
    if (isIdCast) {
      return sendError(res, {
        statusCode: 404,
        code: ERROR_CODES.NOT_FOUND,
        message: USER_ERROR_MESSAGES.NOT_FOUND,
        requestId,
      });
    }
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: USER_ERROR_MESSAGES.INTERNAL_ERROR,
      requestId,
    });
  }

  if (err && err.code === 11000) {
    logger.warn(
      { err, ...requestMeta, keyPattern: err.keyPattern },
      'MongoDB duplicate key error'
    );
    return sendError(res, {
      statusCode: 409,
      code: ERROR_CODES.DUPLICATE_RESOURCE,
      message: formatDuplicateKeyMessage(err),
      requestId,
    });
  }

  if (
    err &&
    err.statusCode === 403 &&
    typeof err.message === 'string' &&
    err.message.toLowerCase().includes('cors')
  ) {
    logger.warn(
      { ...requestMeta, origin: req.headers?.origin },
      'Origin blocked by CORS policy'
    );
    return sendError(res, {
      statusCode: 403,
      code: ERROR_CODES.FORBIDDEN,
      message: USER_ERROR_MESSAGES.FORBIDDEN,
      requestId,
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    logger.warn({ err, ...requestMeta }, 'Malformed JSON request body');
    return sendError(res, {
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: USER_ERROR_MESSAGES.INTERNAL_ERROR,
      requestId,
    });
  }

  if (err && err.type === 'entity.too.large') {
    logger.warn({ err, ...requestMeta }, 'Request payload too large');
    return sendError(res, {
      statusCode: 413,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: USER_ERROR_MESSAGES.INTERNAL_ERROR,
      requestId,
    });
  }

  logger.error({ err, ...requestMeta }, 'Unhandled error');

  return sendError(res, {
    statusCode: 500,
    code: ERROR_CODES.INTERNAL_ERROR,
    message: USER_ERROR_MESSAGES.INTERNAL_ERROR,
    requestId,
  });
}
