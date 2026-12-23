import mongoose from 'mongoose';
import { Job } from '../jobs/job.model.js';
import { Application } from '../applications/application.model.js';
import { Interview } from '../interviews/interview.model.js';
import { ALL_STAGES, INTERVIEW_STATUSES, JOB_STATUSES } from '../../utils/constants.js';

export async function getOverviewAnalytics(query = {}) {
  const jobFilter = {};
  const appFilter = {};
  const interviewFilter = {
    status: { $in: [INTERVIEW_STATUSES.SCHEDULED, INTERVIEW_STATUSES.RESCHEDULED] },
    scheduledStartUtc: { $gte: new Date() },
  };

  if (query.jobId) {
    const jobObjId = new mongoose.Types.ObjectId(query.jobId);
    jobFilter._id = jobObjId;
    appFilter.jobId = jobObjId;
    interviewFilter.jobId = jobObjId;
  }

  if (query.dateFrom || query.dateTo) {
    appFilter.appliedAt = {};
    if (query.dateFrom) appFilter.appliedAt.$gte = new Date(query.dateFrom);
    if (query.dateTo) appFilter.appliedAt.$lte = new Date(query.dateTo);
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalJobs,
    publishedJobs,
    totalApplications,
    activeApplications,
    stageAgg,
    recentApplications7d,
    upcomingInterviews,
  ] = await Promise.all([
    Job.countDocuments(jobFilter),
    Job.countDocuments({ ...jobFilter, status: JOB_STATUSES.PUBLISHED }),
    Application.countDocuments(appFilter),
    Application.countDocuments({ ...appFilter, isActive: true }),
    Application.aggregate([
      { $match: { ...appFilter, isActive: true } },
      { $group: { _id: '$stage', count: { $sum: 1 } } },
    ]),
    Application.countDocuments({
      ...appFilter,
      appliedAt: { ...(appFilter.appliedAt || {}), $gte: sevenDaysAgo },
    }),
    Interview.countDocuments(interviewFilter),
  ]);

  const applicationsByStage = {};
  for (const stage of ALL_STAGES) {
    applicationsByStage[stage] = 0;
  }
  for (const row of stageAgg) {
    if (row._id && Object.prototype.hasOwnProperty.call(applicationsByStage, row._id)) {
      applicationsByStage[row._id] = row.count;
    }
  }

  return {
    activeJobs: publishedJobs,
    totalJobs,
    publishedJobs,
    totalApplications,
    activeApplications,
    applicationsByStage,
    recentApplications7d,
    upcomingInterviews,
  };
}
