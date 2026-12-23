import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 30000,
    pool: 'forks',
    include: ['src/**/*.test.js'],
    env: {
      NODE_ENV: 'test',
      JWT_ACCESS_SECRET: 'test-jwt-access-secret-minimum-32-characters-long-123456',
      CLIENT_URL: 'http://localhost:5173',
      CORS_ORIGINS: 'http://localhost:5173',
      STORAGE_BUCKET: 'test-bucket',
      EMAIL_PROVIDER: 'mock',
      LOG_LEVEL: 'silent',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/smarthire_test',
    },
  },
});
