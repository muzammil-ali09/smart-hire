import mongoose from 'mongoose';
import { STAFF_ROLES } from '../../../utils/constants.js';

const staffInvitationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    role: {
      type: String,
      enum: STAFF_ROLES,
      required: true,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'revoked', 'expired'],
      default: 'pending',
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

staffInvitationSchema.index({ email: 1, status: 1 });
staffInvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 2592000 });

export const StaffInvitation = mongoose.model(
  'StaffInvitation',
  staffInvitationSchema,
  'staff_invitations'
);
