import { S3Client } from '@aws-sdk/client-s3';
import { env } from './env.js';

let s3ClientInstance = null;

export function getS3Client() {
  if (s3ClientInstance) {
    return s3ClientInstance;
  }

  const config = {
    region: env.STORAGE_REGION || 'auto',
  };

  if (env.STORAGE_ENDPOINT) {
    config.endpoint = env.STORAGE_ENDPOINT;
    config.forcePathStyle = env.STORAGE_PROVIDER === 'r2';
  }

  if (env.STORAGE_ACCESS_KEY_ID && env.STORAGE_SECRET_ACCESS_KEY) {
    config.credentials = {
      accessKeyId: env.STORAGE_ACCESS_KEY_ID,
      secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
    };
  }

  s3ClientInstance = new S3Client(config);
  return s3ClientInstance;
}

export function resetS3Client() {
  s3ClientInstance = null;
}
