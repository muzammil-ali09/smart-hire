import crypto from 'node:crypto';
import { vi } from 'vitest';

export function createMockStorage() {
  const store = new Map();

  return {
    store,
    buildCvObjectKey: (userId, ext) => `cvs/${userId}/${crypto.randomUUID()}${ext}`,
    sha256Hex: (buf) => crypto.createHash('sha256').update(buf).digest('hex'),
    uploadPrivateObject: vi.fn(async ({ key, buffer, contentType }) => {
      store.set(key, { buffer, contentType });
      return {
        key,
        sizeBytes: buffer.length,
        sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
      };
    }),
    deleteObject: vi.fn(async (key) => {
      store.delete(key);
    }),
    createPresignedDownloadUrl: vi.fn(async ({ key, expiresInSeconds = 300 }) => ({
      url: `https://mock-storage.local/${key}?sig=test`,
      expiresInSeconds,
    })),
    getObjectBuffer: vi.fn(async (key) => {
      const entry = store.get(key);
      if (!entry) {
        throw new Error(`Mock storage object not found: ${key}`);
      }
      return entry;
    }),
  };
}
