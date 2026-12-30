import { verifyAccessToken } from '../services/token.service.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES, USER_STATUSES } from '../utils/constants.js';
import { USER_ERROR_MESSAGES } from '../utils/userErrorMessages.js';
import { User } from '../modules/users/user.model.js';

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(AppError.unauthorized(USER_ERROR_MESSAGES.UNAUTHORIZED));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(AppError.unauthorized(USER_ERROR_MESSAGES.UNAUTHORIZED));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(
        AppError.unauthorized(
          USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
          ERROR_CODES.UNAUTHORIZED
        )
      );
    }

    const user = await User.findById(payload.sub)
      .select('_id email firstName lastName role status isEmailVerified tokenVersion timezone department jobTitle')
      .lean();

    if (!user) {
      return next(AppError.unauthorized(USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID));
    }

    if (user.status !== USER_STATUSES.ACTIVE) {
      return next(
        AppError.forbidden(
          USER_ERROR_MESSAGES.ACCOUNT_DISABLED,
          ERROR_CODES.ACCOUNT_DISABLED
        )
      );
    }

    if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
      return next(AppError.unauthorized(USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID));
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
      timezone: user.timezone || 'UTC',
      department: user.department || '',
      jobTitle: user.jobTitle || '',
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
