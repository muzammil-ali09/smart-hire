import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createMockStorage } from '../../tests/helpers/mockStorage.js';

const mockStorage = createMockStorage();
vi.mock('../../services/storage.service.js', () => mockStorage);

import { createApp } from '../../app.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../../tests/helpers/testDb.js';
import { createTestUser } from '../../tests/helpers/authHelper.js';
import { ROLES } from '../../utils/constants.js';

const VALID_PDF_BUFFER = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');

describe('Candidates & CV Module', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    mockStorage.store.clear();
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('rejects spoofed PDF failing magic-byte signature validation', async () => {
    const { authHeader } = await createTestUser({ role: ROLES.CANDIDATE });

    const res = await request(app)
      .post('/api/v1/candidates/me/cv')
      .set('Authorization', authHeader)
      .attach('cv', Buffer.from('NOT A REAL PDF FILE CONTENT'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE');
  });

  it('uploads a valid PDF and enforces strict download authorization', async () => {
    const { authHeader: ownerAuth } = await createTestUser({ role: ROLES.CANDIDATE });
    const { authHeader: otherCandidateAuth } = await createTestUser({ role: ROLES.CANDIDATE });
    const { authHeader: adminAuth } = await createTestUser({ role: ROLES.ADMIN });

    const uploadRes = await request(app)
      .post('/api/v1/candidates/me/cv')
      .set('Authorization', ownerAuth)
      .attach('cv', VALID_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(uploadRes.status).toBe(201);
    const { fileKey } = uploadRes.body.data.cv;
    expect(fileKey).toMatch(/^cvs\//);

    // Other candidate is forbidden
    const forbiddenRes = await request(app)
      .post('/api/v1/candidates/cv/download-url')
      .set('Authorization', otherCandidateAuth)
      .send({ fileKey });
    expect(forbiddenRes.status).toBe(403);

    // Admin is allowed
    const adminRes = await request(app)
      .post('/api/v1/candidates/cv/download-url')
      .set('Authorization', adminAuth)
      .send({ fileKey });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.url).toBeTruthy();
    expect(adminRes.body.data.expiresInSeconds).toBe(300);
  });
});
