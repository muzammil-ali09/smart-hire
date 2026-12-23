import mongoose from 'mongoose';
import { ALL_ROLES, ROLES, USER_STATUSES } from '../../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: true,
      default: ROLES.CANDIDATE,
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUSES),
      default: USER_STATUSES.ACTIVE,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    jobTitle: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

userSchema.index({ role: 1, status: 1 });

export const User = mongoose.model('User', userSchema, 'users');
