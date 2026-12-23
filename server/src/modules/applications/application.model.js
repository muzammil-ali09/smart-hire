import mongoose from 'mongoose';
import { ALL_STAGES, STAGES } from '../../utils/constants.js';

const cvSnapshotSchema = new mongoose.Schema(
  {
    fileKey: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    uploadedAt: { type: Date, required: true },
  },
  { _id: false }
);

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorRole: {
      type: String,
      required: true,
    },
    previousStage: {
      type: String,
      default: null,
    },
    newStage: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const aiMatchSummarySchema = new mongoose.Schema(
  {
    score: { type: Number, min: 0, max: 100 },
    label: {
      type: String,
      enum: ['Strong Fit', 'Moderate Fit', 'Partial Fit', 'Low Fit'],
    },
    matchedCriteria: { type: [String], default: [] },
    skillGaps: { type: [String], default: [] },
    evidenceSnippets: {
      type: [
        {
          requirement: { type: String },
          evidence: { type: String },
          _id: false,
        },
      ],
      default: [],
    },
    explanation: { type: String, default: '' },
    isAdvisoryOnly: { type: Boolean, default: true },
    generatedAt: { type: Date, default: null },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    candidateProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CandidateProfile',
      required: true,
    },
    assignedRecruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    stage: {
      type: String,
      enum: ALL_STAGES,
      default: STAGES.APPLIED,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    withdrawnAt: {
      type: Date,
      default: null,
    },
    withdrawalReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
    cvSnapshot: {
      type: cvSnapshotSchema,
      required: true,
    },
    parsedResumeSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    aiMatchSummary: {
      type: aiMatchSummarySchema,
      default: null,
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

applicationSchema.index(
  { jobId: 1, candidateId: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true },
    name: 'unique_active_job_candidate_application',
  }
);
applicationSchema.index({ jobId: 1, stage: 1, appliedAt: -1 });
applicationSchema.index({ candidateId: 1, appliedAt: -1 });
applicationSchema.index({ assignedRecruiterId: 1, stage: 1 });
applicationSchema.index({ 'cvSnapshot.fileKey': 1 }, { sparse: true });

export const Application = mongoose.model(
  'Application',
  applicationSchema,
  'applications'
);
