import { logger } from '../services/logger.service.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';
import {
  USER_ERROR_MESSAGES,
  formatZodIssuesForUser,
} from '../utils/userErrorMessages.js';

function isIdParamIssue(issue) {
  const paramName = Array.isArray(issue?.path) ? String(issue.path[0] || '') : '';
  if (!paramName) return false;
  return (
    paramName === 'id' ||
    paramName === 'idOrSlug' ||
    paramName.endsWith('Id') ||
    /\bobject\s*id\b|\binvalid\s+\w*\s*id\b/i.test(issue?.message || '')
  );
}

export function validate(schemas = {}) {
  return (req, _res, next) => {
    const requestMeta = {
      requestId: req.id,
      path: req.originalUrl,
      method: req.method,
    };

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        logger.warn(
          { ...requestMeta, target: 'params', issues: result.error.issues },
          'Request params validation failed'
        );
        const hasInvalidId = result.error.issues.some(isIdParamIssue);
        if (hasInvalidId) {
          return next(
            AppError.notFound(USER_ERROR_MESSAGES.NOT_FOUND, ERROR_CODES.NOT_FOUND)
          );
        }
        return next(
          AppError.badRequest(
            USER_ERROR_MESSAGES.VALIDATION_INVALID,
            ERROR_CODES.VALIDATION_ERROR
          )
        );
      }
      req.params = result.data;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        logger.warn(
          { ...requestMeta, target: 'query', issues: result.error.issues },
          'Request query validation failed'
        );
        return next(
          AppError.badRequest(
            USER_ERROR_MESSAGES.QUERY_INVALID,
            ERROR_CODES.VALIDATION_ERROR
          )
        );
      }
      req.validatedQuery = result.data;
      Object.defineProperty(req, 'query', {
        value: result.data,
        writable: true,
        configurable: true,
      });
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        const formatted = formatZodIssuesForUser(result.error.issues);
        logger.warn(
          {
            ...requestMeta,
            target: 'body',
            issues: result.error.issues,
            exposedFieldCount: formatted.details?.length || 0,
          },
          'Request body validation failed'
        );
        return next(
          AppError.badRequest(
            formatted.message,
            ERROR_CODES.VALIDATION_ERROR,
            formatted.details
          )
        );
      }
      req.body = result.data;
    }

    return next();
  };
}
