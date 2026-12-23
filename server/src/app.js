import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';

import { env } from './config/env.js';
import { corsOptions } from './config/cors.js';
import { getDbStateLabel } from './config/db.js';
import { logger } from './services/logger.service.js';
import { requestId } from './middlewares/requestId.js';
import { globalLimiter } from './middlewares/rateLimiters.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import jobsRoutes from './modules/jobs/jobs.routes.js';
import candidatesRoutes from './modules/candidates/candidates.routes.js';
import applicationsRoutes from './modules/applications/applications.routes.js';
import interviewsRoutes from './modules/interviews/interviews.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.isProd) {
    app.set('trust proxy', 1);
  }

  app.use(requestId);
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  if (!env.isTest) {
    app.use(
      pinoHttp({
        logger,
        genReqId: (req) => req.id,
        autoLogging: {
          ignore: (req) => req.url === '/health',
        },
      })
    );
  }

  // Unversioned fast liveness probe (for Render)
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  app.use('/api', globalLimiter);

  // Versioned readiness probe
  app.get('/api/v1/health', (_req, res) => {
    const dbState = getDbStateLabel();
    const isHealthy = dbState === 'connected';
    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      data: {
        status: isHealthy ? 'ok' : 'degraded',
        db: dbState,
        uptimeSeconds: Math.floor(process.uptime()),
        version: env.APP_VERSION,
      },
    });
  });

  // Domain module routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/jobs', jobsRoutes);
  app.use('/api/v1/candidates', candidatesRoutes);
  app.use('/api/v1/applications', applicationsRoutes);
  app.use('/api/v1/interviews', interviewsRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/audit', auditRoutes);
  app.use('/api/v1/ai', aiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
