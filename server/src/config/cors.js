import { env } from './env.js';

const allowedOrigins = new Set(env.corsOrigins);

export const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.has(normalized)) {
      return callback(null, true);
    }
    const err = new Error('Origin not allowed by CORS');
    err.statusCode = 403;
    return callback(err, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86400,
};

export function isAllowedOrigin(origin) {
  if (!origin) return false;
  return allowedOrigins.has(origin.replace(/\/+$/, ''));
}
