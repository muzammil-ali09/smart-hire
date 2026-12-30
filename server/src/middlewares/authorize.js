import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';
import { USER_ERROR_MESSAGES } from '../utils/userErrorMessages.js';

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized(USER_ERROR_MESSAGES.UNAUTHORIZED));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden(USER_ERROR_MESSAGES.FORBIDDEN, ERROR_CODES.FORBIDDEN)
      );
    }
    return next();
  };
}
