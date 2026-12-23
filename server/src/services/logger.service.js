import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: 'smarthire-api', env: env.NODE_ENV },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'password',
      'newPassword',
      'passwordHash',
      'token',
      'refreshToken',
      'accessToken',
      'GEMINI_API_KEY',
      '*.password',
      '*.newPassword',
      '*.token',
      '*.authorization',
      '*.cookie',
    ],
    censor: '[REDACTED]',
  },
});
