import { ERROR_CODES } from './constants.js';

export class AppError extends Error {
  constructor(
    message,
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

  static badRequest(message, code = ERROR_CODES.VALIDATION_ERROR, details) {
    return new AppError(message, { statusCode: 400, code, details });
  }

  static unauthorized(message = 'Authentication required', code = ERROR_CODES.UNAUTHORIZED) {
    return new AppError(message, { statusCode: 401, code });
  }

  static forbidden(message = 'Access denied', code = ERROR_CODES.FORBIDDEN) {
    return new AppError(message, { statusCode: 403, code });
  }

  static notFound(message = 'Resource not found', code = ERROR_CODES.NOT_FOUND) {
    return new AppError(message, { statusCode: 404, code });
  }

  static conflict(message, code = ERROR_CODES.DUPLICATE_RESOURCE, details) {
    return new AppError(message, { statusCode: 409, code, details });
  }

  static tooManyRequests(message = 'Too many requests', code = ERROR_CODES.RATE_LIMITED) {
    return new AppError(message, { statusCode: 429, code });
  }

  static internal(message = 'Internal server error', code = ERROR_CODES.INTERNAL_ERROR) {
    return new AppError(message, { statusCode: 500, code });
  }
}
