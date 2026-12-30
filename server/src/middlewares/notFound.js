import { AppError } from '../utils/AppError.js';
import { USER_ERROR_MESSAGES } from '../utils/userErrorMessages.js';

export function notFound(_req, _res, next) {
  next(AppError.notFound(USER_ERROR_MESSAGES.NOT_FOUND));
}
