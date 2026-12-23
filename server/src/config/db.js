import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../services/logger.service.js';

mongoose.set('strictQuery', true);

export async function connectDB() {
  const maxRetries = 5;
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      attempt += 1;
      await mongoose.connect(env.MONGODB_URI, {
        autoIndex: !env.isProd,
        serverSelectionTimeoutMS: 5000,
      });
      logger.info({ attempt }, 'MongoDB connected successfully');
      return mongoose.connection;
    } catch (error) {
      logger.error({ err: error, attempt, maxRetries }, 'MongoDB connection failed');
      if (attempt >= maxRetries) {
        throw error;
      }
      const delayMs = Math.min(1000 * 2 ** (attempt - 1), 10000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected');
  }
}

export function getDbStateLabel() {
  switch (mongoose.connection.readyState) {
    case 1:
      return 'connected';
    case 2:
      return 'connecting';
    case 3:
      return 'disconnecting';
    default:
      return 'disconnected';
  }
}
