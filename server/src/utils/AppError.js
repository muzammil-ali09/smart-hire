import { ERROR_CODES } from './constants.js';
import { USER_ERROR_MESSAGES } from './userErrorMessages.js';

export class AppError extends Error {
  constructor(
    message = USER_ERROR_MESSAGES.INTERNAL_ERROR,
    { statusCode = 500, code = ERROR_CODES.INTERNAL_ERROR, details = undefined } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(
    message = USER_ERROR_MESSAGES.VALIDATION_INVALID,
    code = ERROR_CODES.VALIDATION_ERROR,
    details
  ) {
    return new AppError(message, { statusCode: 400, code, details });
  }

  static unauthorized(
    message = USER_ERROR_MESSAGES.UNAUTHORIZED,
    code = ERROR_CODES.UNAUTHORIZED
  ) {
    return new AppError(message, { statusCode: 401, code });
  }

  static forbidden(
    message = USER_ERROR_MESSAGES.FORBIDDEN,
    code = ERROR_CODES.FORBIDDEN
  ) {
    return new AppError(message, { statusCode: 403, code });
  }

  static notFound(
    message = USER_ERROR_MESSAGES.NOT_FOUND,
    code = ERROR_CODES.NOT_FOUND
  ) {
    return new AppError(message, { statusCode: 404, code });
  }

  static conflict(
    message = USER_ERROR_MESSAGES.DUPLICATE_RESOURCE,
    code = ERROR_CODES.DUPLICATE_RESOURCE,
    details
  ) {
    return new AppError(message, { statusCode: 409, code, details });
  }

  static tooManyRequests(
    message = USER_ERROR_MESSAGES.RATE_LIMITED,
    code = ERROR_CODES.RATE_LIMITED
  ) {
    return new AppError(message, { statusCode: 429, code });
  }

  static internal(
    message = USER_ERROR_MESSAGES.INTERNAL_ERROR,
    code = ERROR_CODES.INTERNAL_ERROR
  ) {
    return new AppError(message, { statusCode: 500, code });
  }
}
