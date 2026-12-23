import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../../tests/helpers/testDb.js';
import { createTestUser } from '../../tests/helpers/authHelper.js';
import { CandidateProfile } from '../candidates/candidateProfile.model.js';
import { Job } from '../jobs/job.model.js';
import { JOB_STATUSES, ROLES, STAGES } from '../../utils/constants.js';

describe('Applications Module', () => {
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

  async function seedPublishedJobAndCandidate() {
    const { user: admin, authHeader: adminAuth } = await createTestUser({ role: ROLES.ADMIN });
    const { user: candidate, authHeader: candidateAuth } = await createTestUser({
      role: ROLES.CANDIDATE,
    });

    const job = await Job.create({
      title: 'Full Stack Developer',
      slug: `full-stack-${Date.now()}`,
      department: 'Engineering',
      location: 'Remote',
      workMode: 'remote',
      employmentType: 'full_time',
      description: 'Develop modern full-stack recruitment software with React and Express.',
      status: JOB_STATUSES.PUBLISHED,
      publishedAt: new Date(),
      createdBy: admin._id,
    });

    await CandidateProfile.create({
      userId: candidate._id,
      cv: {
        fileKey: `cvs/${candidate._id}/resume.pdf`,
        originalName: 'resume.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        sha256: 'abc',
        uploadedAt: new Date(),
      },
    });

    return { adminAuth, candidateAuth, job, candidate };
  }

  it('prevents duplicate active application but allows re-apply after withdrawal', async () => {
    const { candidateAuth, job } = await seedPublishedJobAndCandidate();

    const firstApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', candidateAuth)
      .send({ jobId: String(job._id), coverLetter: 'Excited to apply!' });
    expect(firstApply.status).toBe(201);
    const appId = firstApply.body.data.application.id;

    const dupApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', candidateAuth)
      .send({ jobId: String(job._id) });
    expect(dupApply.status).toBe(409);
    expect(dupApply.body.error.code).toBe('DUPLICATE_RESOURCE');

    const withdrawRes = await request(app)
      .post(`/api/v1/applications/${appId}/withdraw`)
      .set('Authorization', candidateAuth)
      .send({ reason: 'Found another opportunity' });
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.data.application.isActive).toBe(false);

    const reApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', candidateAuth)
      .send({ jobId: String(job._id) });
    expect(reApply.status).toBe(201);
  });

  it('enforces valid stage transitions and appends immutable statusHistory', async () => {
    const { adminAuth, candidateAuth, job } = await seedPublishedJobAndCandidate();

    const applyRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', candidateAuth)
      .send({ jobId: String(job._id) });
    const appId = applyRes.body.data.application.id;

    // Illegal jump Applied -> Offer
    const badJump = await request(app)
      .patch(`/api/v1/applications/${appId}/stage`)
      .set('Authorization', adminAuth)
      .send({ newStage: STAGES.OFFER });
    expect(badJump.status).toBe(400);
    expect(badJump.body.error.code).toBe('INVALID_STATE_TRANSITION');

    // Valid transition Applied -> Screening
    const goodStep = await request(app)
      .patch(`/api/v1/applications/${appId}/stage`)
      .set('Authorization', adminAuth)
      .send({ newStage: STAGES.SCREENING, notes: 'Strong initial CV' });
    expect(goodStep.status).toBe(200);
    expect(goodStep.body.data.application.stage).toBe(STAGES.SCREENING);
    expect(goodStep.body.data.application.statusHistory).toHaveLength(2);
  });
});
