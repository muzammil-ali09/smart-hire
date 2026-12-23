import mongoose from 'mongoose';

const aiUsageLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userRole: {
      type: String,
      required: true,
    },
    operation: {
      type: String,
      enum: ['resume_parse', 'job_match'],
      required: true,
    },
    model: {
      type: String,
      required: true,
    },
    resourceType: {
      type: String,
      enum: ['candidate_profile', 'application', 'job'],
      required: true,
    },
    resourceId: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['success', 'validation_failed', 'timeout', 'quota_exceeded', 'error'],
      required: true,
    },
    latencyMs: {
      type: Number,
      required: true,
    },
    inputTokens: {
      type: Number,
      default: null,
    },
    outputTokens: {
      type: Number,
      default: null,
    },
    errorCode: {
      type: String,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
    timestamps: false,
  }
);

aiUsageLogSchema.index({ userId: 1, operation: 1, createdAt: -1 });

export const AiUsageLog = mongoose.model('AiUsageLog', aiUsageLogSchema, 'ai_usage_logs');
