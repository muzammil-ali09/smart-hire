import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../../tests/helpers/testDb.js';
import { createTestUser } from '../../tests/helpers/authHelper.js';
import { RefreshToken } from './models/refreshToken.model.js';
import { StaffInvitation } from './models/staffInvitation.model.js';
import { AuditLog } from '../audit/auditLog.model.js';
import { ROLES } from '../../utils/constants.js';
import { hashToken } from '../../services/token.service.js';

describe('Auth Module', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('registers a candidate only and sets HttpOnly refresh cookie', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      password: 'Password1!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe(ROLES.CANDIDATE);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/v1/auth/register').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      password: 'Password1!',
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Jane2',
      lastName: 'Doe',
      email: 'jane@example.com',
      password: 'Password1!',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_RESOURCE');
  });

  it('rotates refresh token and revokes entire family on reuse detection', async () => {
    const agent = request.agent(app);
    const registerRes = await agent.post('/api/v1/auth/register').send({
      firstName: 'Alice',
      lastName: 'Smith',
      email: 'alice@example.com',
      password: 'Password1!',
    });
    const firstCookie = registerRes.headers['set-cookie'][0];

    const refreshRes1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie);
    expect(refreshRes1.status).toBe(200);
    expect(refreshRes1.body.data.accessToken).toBeTruthy();
    const secondCookie = refreshRes1.headers['set-cookie'][0];

    // Reuse old rotated token -> triggers reuse detection
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie);
    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.error.code).toBe('REFRESH_TOKEN_INVALID');

    // Second (previously valid) token in the same family must now be revoked
    const afterReuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', secondCookie);
    expect(afterReuseRes.status).toBe(401);

    const activeTokens = await RefreshToken.countDocuments({ revokedAt: null });
    expect(activeTokens).toBe(0);

    const audit = await AuditLog.findOne({ action: 'auth.refresh_reuse_detected' }).lean();
    expect(audit).toBeTruthy();
  });

  it('allows only admin to create, list, and revoke staff invitations', async () => {
    const { authHeader: candidateAuth } = await createTestUser({ role: ROLES.CANDIDATE });
    const { authHeader: adminAuth } = await createTestUser({
      email: 'admin@example.com',
      role: ROLES.ADMIN,
    });

    const forbiddenRes = await request(app)
      .post('/api/v1/auth/invitations')
      .set('Authorization', candidateAuth)
      .send({ email: 'staff@example.com', role: ROLES.RECRUITER });
    expect(forbiddenRes.status).toBe(403);

    const createRes = await request(app)
      .post('/api/v1/auth/invitations')
      .set('Authorization', adminAuth)
      .send({
        email: 'recruiter@example.com',
        role: ROLES.RECRUITER,
        department: 'Talent',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.invitation.status).toBe('pending');
    expect(createRes.body.data.invitation.tokenHash).toBeUndefined();

    const listRes = await request(app)
      .get('/api/v1/auth/invitations')
      .set('Authorization', adminAuth);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const inviteId = createRes.body.data.invitation.id;
    const revokeRes = await request(app)
      .post(`/api/v1/auth/invitations/${inviteId}/revoke`)
      .set('Authorization', adminAuth);
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.data.invitation.status).toBe('revoked');
  });

  it('accepts a valid staff invitation and creates user with invited role', async () => {
    const { user: admin } = await createTestUser({
      email: 'admin@example.com',
      role: ROLES.ADMIN,
    });
    const rawToken = 'valid-invite-token-1234567890abcdef';
    await StaffInvitation.create({
      email: 'hm@example.com',
      role: ROLES.HIRING_MANAGER,
      department: 'Engineering',
      tokenHash: hashToken(rawToken),
      status: 'pending',
      invitedBy: admin._id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const res = await request(app).post('/api/v1/auth/invitations/accept').send({
      token: rawToken,
      firstName: 'Harry',
      lastName: 'Manager',
      password: 'Password1!',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe(ROLES.HIRING_MANAGER);
    expect(res.body.data.user.isEmailVerified).toBe(true);
  });
});
