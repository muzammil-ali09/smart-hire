import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    familyId: {
      type: String,
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    replacedByTokenHash: {
      type: String,
      default: null,
    },
    revocationReason: {
      type: String,
      enum: [
        'logout',
        'rotated',
        'reuse_detected',
        'password_reset',
        'admin_revoked',
        'account_status_changed',
        'expired',
        null,
      ],
      default: null,
    },
    ipAddress: {
      type: String,
      maxlength: 64,
      default: '',
    },
    userAgent: {
      type: String,
      maxlength: 512,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

refreshTokenSchema.index({ familyId: 1 });
refreshTokenSchema.index({ userId: 1, revokedAt: 1 });
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = mongoose.model(
  'RefreshToken',
  refreshTokenSchema,
  'refresh_tokens'
);
