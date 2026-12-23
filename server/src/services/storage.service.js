import crypto from 'node:crypto';
import {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';
import { getS3Client } from '../config/storage.js';
import { sanitizeFilename } from '../utils/fileSignature.js';

export function buildCvObjectKey(userId, ext) {
  const safeExt = ext.startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`;
  return `cvs/${userId}/${crypto.randomUUID()}${safeExt}`;
}

export function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export async function uploadPrivateObject({ key, buffer, contentType, metadata = {} }) {
  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    ACL: 'private',
    Metadata: metadata,
  });
  await client.send(command);
  return {
    key,
    sizeBytes: buffer.length,
    sha256: sha256Hex(buffer),
  };
}

export async function deleteObject(key) {
  const client = getS3Client();
  const command = new DeleteObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
  });
  await client.send(command);
}

export async function createPresignedDownloadUrl({
  key,
  originalName,
  contentType,
  expiresInSeconds = env.CV_SIGNED_URL_TTL_SECONDS,
}) {
  const client = getS3Client();
  const safeName = sanitizeFilename(originalName);
  const command = new GetObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
    ResponseContentType: contentType,
  });
  const url = await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  return { url, expiresInSeconds };
}

export async function getObjectBuffer(key) {
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
  });
  const response = await client.send(command);
  if (!response.Body) {
    throw new Error('Storage object body is empty');
  }
  const chunks = [];
  for await (const chunk of response.Body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return {
    buffer: Buffer.concat(chunks),
    contentType: response.ContentType || 'application/octet-stream',
  };
}
