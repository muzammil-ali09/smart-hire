import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../../tests/helpers/testDb.js';
import { createTestUser } from '../../tests/helpers/authHelper.js';
import { ROLES } from '../../utils/constants.js';

describe('Jobs Module', () => {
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

  const sampleJob = {
    title: 'Senior Backend Engineer',
    department: 'Engineering',
    location: 'Remote',
    workMode: 'remote',
    employmentType: 'full_time',
    experienceLevel: 'senior',
    description: 'Build reliable Node.js and MongoDB APIs for our recruitment platform.',
    requirements: ['5+ years Node.js', 'MongoDB expertise'],
    skills: ['Node.js', 'MongoDB', 'Express'],
  };

  it('keeps draft jobs hidden from public board until published', async () => {
    const { authHeader: recruiterAuth } = await createTestUser({ role: ROLES.RECRUITER });

    const createRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', recruiterAuth)
      .send(sampleJob);
    expect(createRes.status).toBe(201);
    const jobId = createRes.body.data.job.id;
    expect(createRes.body.data.job.status).toBe('draft');

    const publicBefore = await request(app).get('/api/v1/jobs/public');
    expect(publicBefore.status).toBe(200);
    expect(publicBefore.body.data).toHaveLength(0);

    const publishRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/publish`)
      .set('Authorization', recruiterAuth);
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.job.status).toBe('published');

    const publicAfter = await request(app).get('/api/v1/jobs/public');
    expect(publicAfter.status).toBe(200);
    expect(publicAfter.body.data).toHaveLength(1);
  });

  it('forbids candidates and hiring managers from creating jobs', async () => {
    const { authHeader: candidateAuth } = await createTestUser({ role: ROLES.CANDIDATE });
    const { authHeader: hmAuth } = await createTestUser({ role: ROLES.HIRING_MANAGER });

    const candRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', candidateAuth)
      .send(sampleJob);
    expect(candRes.status).toBe(403);

    const hmRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', hmAuth)
      .send(sampleJob);
    expect(hmRes.status).toBe(403);
  });

  it('allows admin to delete draft job but rejects deleting published job', async () => {
    const { authHeader: adminAuth } = await createTestUser({ role: ROLES.ADMIN });

    const draftRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', adminAuth)
      .send(sampleJob);
    const draftId = draftRes.body.data.job.id;

    const delDraft = await request(app)
      .delete(`/api/v1/jobs/${draftId}`)
      .set('Authorization', adminAuth);
    expect(delDraft.status).toBe(200);

    const pubCreate = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', adminAuth)
      .send(sampleJob);
    const pubId = pubCreate.body.data.job.id;
    await request(app)
      .post(`/api/v1/jobs/${pubId}/publish`)
      .set('Authorization', adminAuth);

    const delPub = await request(app)
      .delete(`/api/v1/jobs/${pubId}`)
      .set('Authorization', adminAuth);
    expect(delPub.status).toBe(400);
    expect(delPub.body.error.code).toBe('INVALID_STATE_TRANSITION');
  });
});
