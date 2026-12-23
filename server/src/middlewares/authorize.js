import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden(
          'You do not have permission to perform this action',
          ERROR_CODES.FORBIDDEN
        )
      );
    }
    return next();
  };
}
