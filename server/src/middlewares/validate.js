import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';

export function validate(schemas = {}) {
  return (req, _res, next) => {
    const details = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        details.push(
          ...result.error.issues.map((issue) => ({
            field: `params.${issue.path.join('.')}`,
            message: issue.message,
          }))
        );
      } else {
        req.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        details.push(
          ...result.error.issues.map((issue) => ({
            field: `query.${issue.path.join('.')}`,
            message: issue.message,
          }))
        );
      } else {
        req.validatedQuery = result.data;
        Object.defineProperty(req, 'query', {
          value: result.data,
          writable: true,
          configurable: true,
        });
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        details.push(
          ...result.error.issues.map((issue) => ({
            field: issue.path.join('.') || 'body',
            message: issue.message,
          }))
        );
      } else {
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      return next(
        AppError.badRequest('Request validation failed', ERROR_CODES.VALIDATION_ERROR, details)
      );
    }

    return next();
  };
}
