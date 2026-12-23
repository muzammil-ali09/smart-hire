import { env } from '../config/env.js';
import { isAllowedOrigin } from '../config/cors.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';

export function originCheck(req, _res, next) {
  if (!env.isProd) {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin) {
    if (!isAllowedOrigin(origin)) {
      return next(
        AppError.forbidden('Request origin is not permitted', ERROR_CODES.FORBIDDEN)
      );
    }
    return next();
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!isAllowedOrigin(refOrigin)) {
        return next(
          AppError.forbidden('Request referer is not permitted', ERROR_CODES.FORBIDDEN)
        );
      }
      return next();
    } catch {
      return next(AppError.forbidden('Invalid referer header', ERROR_CODES.FORBIDDEN));
    }
  }

  return next(AppError.forbidden('Origin header required', ERROR_CODES.FORBIDDEN));
}
