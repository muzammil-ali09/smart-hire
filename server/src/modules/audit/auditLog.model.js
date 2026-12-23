import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },
    actorRole: {
      type: String,
      default: null,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    resourceType: {
      type: String,
      required: true,
      enum: ['user', 'invitation', 'job', 'candidate', 'application', 'interview', 'cv', 'ai'],
    },
    resourceId: {
      type: String,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      maxlength: 64,
      default: null,
    },
    userAgent: {
      type: String,
      maxlength: 512,
      default: null,
    },
    requestId: {
      type: String,
      maxlength: 64,
      default: null,
    },
    createdAt: {
      type: Date,
      immutable: true,
      default: Date.now,
    },
  },
  {
    versionKey: false,
    timestamps: false,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema, 'audit_logs');
