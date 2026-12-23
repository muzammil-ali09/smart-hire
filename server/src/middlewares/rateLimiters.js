import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../utils/constants.js';

function makeHandler(message) {
  return (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: ERROR_CODES.RATE_LIMITED,
        message,
        requestId: req.id,
      },
    });
  };
}

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 10000 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: makeHandler('Too many requests. Please try again later.'),
});

export const authLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 100 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: makeHandler('Too many login attempts. Please try again in 15 minutes.'),
});

export const authRegisterLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: env.isTest ? 1000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: makeHandler('Too many registration attempts. Please try again later.'),
});

export const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: makeHandler('Too many password reset requests. Please try again later.'),
});

export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip,
  handler: makeHandler('Too many file uploads. Please try again later.'),
});

export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip,
  handler: makeHandler('AI request limit reached. Please wait a few minutes and try again.'),
});
