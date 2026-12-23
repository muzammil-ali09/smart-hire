import mongoose from 'mongoose';
import {
  FEEDBACK_RECOMMENDATIONS,
  INTERVIEW_STATUSES,
  INTERVIEW_TYPES,
} from '../../utils/constants.js';

const feedbackSchema = new mongoose.Schema(
  {
    interviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    recommendation: {
      type: String,
      enum: FEEDBACK_RECOMMENDATIONS,
      required: true,
    },
    strengths: { type: String, trim: true, maxlength: 2000, default: '' },
    concerns: { type: String, trim: true, maxlength: 2000, default: '' },
    technicalScore: { type: Number, min: 1, max: 5, default: null },
    communicationScore: { type: Number, min: 1, max: 5, default: null },
    submittedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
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
    round: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    interviewType: {
      type: String,
      enum: INTERVIEW_TYPES,
      required: true,
    },
    scheduledStartUtc: {
      type: Date,
      required: true,
    },
    scheduledEndUtc: {
      type: Date,
      required: true,
    },
    timezone: {
      type: String,
      required: true,
      trim: true,
    },
    meetingLinkOrLocation: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    status: {
      type: String,
      enum: Object.values(INTERVIEW_STATUSES),
      default: INTERVIEW_STATUSES.SCHEDULED,
    },
    interviewers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one interviewer must be assigned.',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cancelledReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    feedback: {
      type: [feedbackSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

interviewSchema.index({
  interviewers: 1,
  status: 1,
  scheduledStartUtc: 1,
  scheduledEndUtc: 1,
});
interviewSchema.index({ candidateId: 1, scheduledStartUtc: 1 });
interviewSchema.index({ applicationId: 1, round: 1 });

export const Interview = mongoose.model('Interview', interviewSchema, 'interviews');
