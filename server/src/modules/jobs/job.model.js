import mongoose from 'mongoose';
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  WORK_MODES,
} from '../../utils/constants.js';

const salaryRangeSchema = new mongoose.Schema(
  {
    min: { type: Number, min: 0, default: null },
    max: { type: Number, min: 0, default: null },
    currency: { type: String, trim: true, maxlength: 10, default: 'USD' },
    isPublic: { type: Boolean, default: false },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'onsite',
    },
    employmentType: {
      type: String,
      enum: EMPLOYMENT_TYPES,
      required: true,
    },
    experienceLevel: {
      type: String,
      enum: EXPERIENCE_LEVELS,
      default: 'mid',
    },
    description: {
      type: String,
      required: true,
      minlength: 20,
      maxlength: 10000,
    },
    requirements: {
      type: [String],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    salaryRange: {
      type: salaryRangeSchema,
      default: () => ({ min: null, max: null, currency: 'USD', isPublic: false }),
    },
    status: {
      type: String,
      enum: Object.values(JOB_STATUSES),
      default: JOB_STATUSES.DRAFT,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    applicationDeadline: {
      type: Date,
      default: null,
    },
    openings: {
      type: Number,
      default: 1,
      min: 1,
      max: 1000,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hiringManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedRecruiters: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

jobSchema.index({ status: 1, publishedAt: -1 });
jobSchema.index({ department: 1, employmentType: 1, status: 1 });
jobSchema.index({ createdBy: 1, status: 1 });
jobSchema.index(
  { title: 'text', department: 'text', description: 'text', skills: 'text' },
  {
    weights: { title: 10, skills: 6, department: 4, description: 1 },
    name: 'job_weighted_text_search',
  }
);

export const Job = mongoose.model('Job', jobSchema, 'jobs');
