import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { connectTestDb, clearTestDb, closeTestDb } from '../../tests/helpers/testDb.js';
import { createTestUser } from '../../tests/helpers/authHelper.js';
import { Job } from '../jobs/job.model.js';
import { CandidateProfile } from '../candidates/candidateProfile.model.js';
import { Application } from '../applications/application.model.js';
import { JOB_STATUSES, ROLES, STAGES } from '../../utils/constants.js';

describe('Interviews Module', () => {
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

  it('detects overlapping interviewer conflicts (409) and restricts feedback to assigned interviewers', async () => {
    const { user: recruiter, authHeader: recruiterAuth } = await createTestUser({
      role: ROLES.RECRUITER,
    });
    const { user: interviewer, authHeader: interviewerAuth } = await createTestUser({
      role: ROLES.HIRING_MANAGER,
    });
    const { authHeader: unassignedAuth } = await createTestUser({
      role: ROLES.HIRING_MANAGER,
    });
    const { user: candidate, authHeader: candidateAuth } = await createTestUser({
      role: ROLES.CANDIDATE,
    });

    const job = await Job.create({
      title: 'QA Engineer',
      slug: `qa-${Date.now()}`,
      department: 'Quality',
      location: 'Hybrid',
      employmentType: 'full_time',
      description: 'Ensure product reliability and test coverage across SmartHire.',
      status: JOB_STATUSES.PUBLISHED,
      createdBy: recruiter._id,
      hiringManagerId: interviewer._id,
    });

    const profile = await CandidateProfile.create({ userId: candidate._id });
    const application = await Application.create({
      jobId: job._id,
      candidateId: candidate._id,
      candidateProfileId: profile._id,
      stage: STAGES.INTERVIEW,
      isActive: true,
      cvSnapshot: {
        fileKey: `cvs/${candidate._id}/cv.pdf`,
        originalName: 'cv.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 512,
        uploadedAt: new Date(),
      },
      statusHistory: [
        {
          actorId: candidate._id,
          actorRole: ROLES.CANDIDATE,
          previousStage: null,
          newStage: STAGES.APPLIED,
        },
      ],
    });

    const start1 = '2026-12-28T10:00:00.000Z';
    const end1 = '2026-12-28T11:00:00.000Z';

    const createRes = await request(app)
      .post('/api/v1/interviews')
      .set('Authorization', recruiterAuth)
      .send({
        applicationId: String(application._id),
        round: 1,
        title: 'Technical Interview',
        interviewType: 'technical',
        scheduledStartUtc: start1,
        scheduledEndUtc: end1,
        timezone: 'Asia/Karachi',
        interviewerIds: [String(interviewer._id)],
      });
    expect(createRes.status).toBe(201);
    const interviewId = createRes.body.data.interview.id;

    // Overlapping slot -> 409 INTERVIEW_CONFLICT
    const conflictRes = await request(app)
      .post('/api/v1/interviews')
      .set('Authorization', recruiterAuth)
      .send({
        applicationId: String(application._id),
        round: 2,
        title: 'Panel Interview',
        interviewType: 'panel',
        scheduledStartUtc: '2026-12-28T10:30:00.000Z',
        scheduledEndUtc: '2026-12-28T11:30:00.000Z',
        timezone: 'UTC',
        interviewerIds: [String(interviewer._id)],
      });
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error.code).toBe('INTERVIEW_CONFLICT');

    // Unassigned HM cannot submit feedback
    const forbiddenFeedback = await request(app)
      .post(`/api/v1/interviews/${interviewId}/feedback`)
      .set('Authorization', unassignedAuth)
      .send({ rating: 4, recommendation: 'hire' });
    expect(forbiddenFeedback.status).toBe(403);

    // Assigned interviewer can submit feedback
    const okFeedback = await request(app)
      .post(`/api/v1/interviews/${interviewId}/feedback`)
      .set('Authorization', interviewerAuth)
      .send({
        rating: 5,
        recommendation: 'strong_hire',
        strengths: 'Great problem solving skills.',
      });
    expect(okFeedback.status).toBe(201);
    expect(okFeedback.body.data.interview.feedback).toHaveLength(1);

    // Candidate cannot see feedback
    const candView = await request(app)
      .get('/api/v1/interviews/me')
      .set('Authorization', candidateAuth);
    expect(candView.status).toBe(200);
    expect(candView.body.data[0].feedback).toBeUndefined();
  });
});
