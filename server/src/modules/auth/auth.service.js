import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { User } from '../users/user.model.js';
import { serializeUser } from '../users/users.service.js';
import { RefreshToken } from './models/refreshToken.model.js';
import { StaffInvitation } from './models/staffInvitation.model.js';
import { EmailVerificationToken } from './models/emailVerificationToken.model.js';
import { PasswordResetToken } from './models/passwordResetToken.model.js';
import { auditService } from '../audit/audit.service.js';
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendStaffInvitationEmail,
} from '../../services/email.service.js';
import {
  signAccessToken,
  generateOpaqueToken,
  hashToken,
  generateFamilyId,
} from '../../services/token.service.js';
import { logger } from '../../services/logger.service.js';
import { AppError } from '../../utils/AppError.js';
import { ERROR_CODES, ROLES, USER_STATUSES } from '../../utils/constants.js';
import { USER_ERROR_MESSAGES } from '../../utils/userErrorMessages.js';
import { parsePagination } from '../../utils/pagination.js';

const BCRYPT_COST = 12;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;
const INVITE_TTL_MS = 72 * 60 * 60 * 1000;

function getRefreshExpiresAt() {
  return new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
}

function serializeInvitation(doc) {
  return {
    id: String(doc._id),
    email: doc.email,
    role: doc.role,
    department: doc.department || '',
    status: doc.status,
    invitedBy: doc.invitedBy
      ? typeof doc.invitedBy === 'object' && doc.invitedBy._id
        ? {
            id: String(doc.invitedBy._id),
            firstName: doc.invitedBy.firstName,
            lastName: doc.invitedBy.lastName,
            email: doc.invitedBy.email,
          }
        : String(doc.invitedBy)
      : null,
    acceptedBy: doc.acceptedBy ? String(doc.acceptedBy) : null,
    acceptedAt: doc.acceptedAt || null,
    revokedBy: doc.revokedBy ? String(doc.revokedBy) : null,
    revokedAt: doc.revokedAt || null,
    expiresAt: doc.expiresAt,
    createdAt: doc.createdAt,
  };
}

async function issueSessionTokens({ user, req, familyId = generateFamilyId() }) {
  const accessToken = signAccessToken(user);
  const rawRefreshToken = generateOpaqueToken(48);
  const tokenHash = hashToken(rawRefreshToken);

  await RefreshToken.create({
    userId: user._id,
    familyId,
    tokenHash,
    expiresAt: getRefreshExpiresAt(),
    ipAddress: req?.ip ? String(req.ip).slice(0, 64) : '',
    userAgent: req?.headers?.['user-agent']
      ? String(req.headers['user-agent']).slice(0, 512)
      : '',
  });

  return { accessToken, rawRefreshToken, tokenHash, familyId };
}

async function issueAndSendVerificationEmail(user) {
  await EmailVerificationToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: new Date() } }
  );

  const rawToken = generateOpaqueToken(32);
  await EmailVerificationToken.create({
    userId: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
  });

  const verifyUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/verify-email?token=${encodeURIComponent(rawToken)}`;
  await sendVerificationEmail({
    to: user.email,
    firstName: user.firstName,
    verifyUrl,
  });
}

export async function registerCandidate({ payload, req }) {
  const existing = await User.findOne({ email: payload.email }).lean();
  if (existing) {
    throw AppError.conflict(
      'An account with this email already exists.',
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  const passwordHash = await bcrypt.hash(payload.password, BCRYPT_COST);

  const user = await User.create({
    email: payload.email,
    passwordHash,
    firstName: payload.firstName,
    lastName: payload.lastName,
    role: ROLES.CANDIDATE,
    status: USER_STATUSES.ACTIVE,
    isEmailVerified: false,
    timezone: payload.timezone || 'UTC',
  });

  const session = await issueSessionTokens({ user, req });

  await issueAndSendVerificationEmail(user);

  await auditService.log({
    req,
    actor: user,
    action: 'auth.registered',
    resourceType: 'user',
    resourceId: String(user._id),
    metadata: { role: ROLES.CANDIDATE },
  });

  return {
    user: serializeUser(user),
    accessToken: session.accessToken,
    rawRefreshToken: session.rawRefreshToken,
  };
}

export async function loginUser({ payload, req }) {
  const user = await User.findOne({ email: payload.email }).select('+passwordHash');

  if (!user) {
    await auditService.log({
      req,
      actor: { email: payload.email },
      action: 'auth.login_failed',
      resourceType: 'user',
      metadata: { reason: 'user_not_found' },
    });
    throw AppError.unauthorized('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
  }

  const validPassword = await bcrypt.compare(payload.password, user.passwordHash);
  if (!validPassword) {
    await auditService.log({
      req,
      actor: user,
      action: 'auth.login_failed',
      resourceType: 'user',
      resourceId: String(user._id),
      metadata: { reason: 'invalid_password' },
    });
    throw AppError.unauthorized('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
  }

  if (user.status !== USER_STATUSES.ACTIVE) {
    throw AppError.forbidden(
      'Your account is suspended or deactivated.',
      ERROR_CODES.ACCOUNT_DISABLED
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const session = await issueSessionTokens({ user, req });

  return {
    user: serializeUser(user),
    accessToken: session.accessToken,
    rawRefreshToken: session.rawRefreshToken,
  };
}

export async function refreshSession({ rawRefreshToken, req }) {
  if (!rawRefreshToken) {
    logger.warn({ requestId: req?.id, reason: 'missing' }, 'Refresh session failed');
    throw AppError.unauthorized(
      USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
      ERROR_CODES.REFRESH_TOKEN_INVALID
    );
  }

  const currentHash = hashToken(rawRefreshToken);
  const stored = await RefreshToken.findOne({ tokenHash: currentHash });

  if (!stored) {
    logger.warn({ requestId: req?.id, reason: 'invalid' }, 'Refresh session failed');
    throw AppError.unauthorized(
      USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
      ERROR_CODES.REFRESH_TOKEN_INVALID
    );
  }

  if (stored.revokedAt !== null) {
    if (stored.revocationReason === 'rotated') {
      await RefreshToken.updateMany(
        { familyId: stored.familyId, revokedAt: null },
        { $set: { revokedAt: new Date(), revocationReason: 'reuse_detected' } }
      );

      await auditService.log({
        req,
        actor: { id: String(stored.userId) },
        action: 'auth.refresh_reuse_detected',
        resourceType: 'user',
        resourceId: String(stored.userId),
        metadata: { familyId: stored.familyId },
      });
    }

    logger.warn(
      {
        requestId: req?.id,
        userId: String(stored.userId),
        reason: stored.revocationReason === 'rotated' ? 'reuse_detected' : 'revoked',
      },
      'Refresh session failed'
    );
    throw AppError.unauthorized(
      USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
      ERROR_CODES.REFRESH_TOKEN_INVALID
    );
  }

  if (stored.expiresAt.getTime() <= Date.now()) {
    stored.revokedAt = new Date();
    stored.revocationReason = 'expired';
    await stored.save().catch(() => {});
    logger.warn(
      { requestId: req?.id, userId: String(stored.userId), reason: 'expired' },
      'Refresh session failed'
    );
    throw AppError.unauthorized(
      USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
      ERROR_CODES.REFRESH_TOKEN_INVALID
    );
  }

  const user = await User.findById(stored.userId);
  if (!user || user.status !== USER_STATUSES.ACTIVE) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revocationReason: 'account_status_changed' } }
    );
    logger.warn(
      { requestId: req?.id, userId: String(stored.userId), reason: 'account_unavailable' },
      'Refresh session failed'
    );
    throw AppError.unauthorized(
      USER_ERROR_MESSAGES.ACCOUNT_DISABLED,
      ERROR_CODES.ACCOUNT_DISABLED
    );
  }

  const newRawRefreshToken = generateOpaqueToken(48);
  const newTokenHash = hashToken(newRawRefreshToken);

  const rotated = await RefreshToken.findOneAndUpdate(
    { _id: stored._id, revokedAt: null },
    {
      $set: {
        revokedAt: new Date(),
        revocationReason: 'rotated',
        replacedByTokenHash: newTokenHash,
      },
    },
    { new: true }
  );

  if (!rotated) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revocationReason: 'reuse_detected' } }
    );
    logger.warn(
      { requestId: req?.id, userId: String(stored.userId), reason: 'reuse_detected' },
      'Refresh session failed'
    );
    throw AppError.unauthorized(
      USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
      ERROR_CODES.REFRESH_TOKEN_INVALID
    );
  }

  await RefreshToken.create({
    userId: user._id,
    familyId: stored.familyId,
    tokenHash: newTokenHash,
    expiresAt: getRefreshExpiresAt(),
    ipAddress: req?.ip ? String(req.ip).slice(0, 64) : '',
    userAgent: req?.headers?.['user-agent']
      ? String(req.headers['user-agent']).slice(0, 512)
      : '',
  });

  const accessToken = signAccessToken(user);

  return {
    user: serializeUser(user),
    accessToken,
    rawRefreshToken: newRawRefreshToken,
  };
}

export async function logoutSession({ rawRefreshToken }) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  const stored = await RefreshToken.findOne({ tokenHash }).lean();
  if (!stored) return;

  await RefreshToken.updateMany(
    { familyId: stored.familyId, revokedAt: null },
    { $set: { revokedAt: new Date(), revocationReason: 'logout' } }
  );
}

export async function verifyEmail({ token }) {
  const tokenHash = hashToken(token);
  const record = await EmailVerificationToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw AppError.badRequest('Verification token is invalid or has expired.');
  }

  record.usedAt = new Date();
  await record.save();

  await User.findByIdAndUpdate(record.userId, { $set: { isEmailVerified: true } });
  return { message: 'Email verified' };
}

export async function resendVerificationEmail(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }
  if (user.isEmailVerified) {
    return { message: 'Email is already verified' };
  }
  await issueAndSendVerificationEmail(user);
  return { message: 'Verification email sent' };
}

export async function forgotPassword({ email }) {
  const user = await User.findOne({ email, status: USER_STATUSES.ACTIVE });
  if (!user) {
    return { message: 'If an account exists, a reset link has been sent.' };
  }

  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: new Date() } }
  );

  const rawToken = generateOpaqueToken(32);
  await PasswordResetToken.create({
    userId: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
  });

  const resetUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/reset-password?token=${encodeURIComponent(rawToken)}`;
  await sendPasswordResetEmail({
    to: user.email,
    firstName: user.firstName,
    resetUrl,
  });

  return { message: 'If an account exists, a reset link has been sent.' };
}

export async function resetPassword({ token, newPassword, req }) {
  const tokenHash = hashToken(token);
  const record = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw AppError.badRequest('Password reset token is invalid or has expired.');
  }

  const user = await User.findById(record.userId);
  if (!user) {
    throw AppError.notFound('User account not found');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  record.usedAt = new Date();
  await record.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revocationReason: 'password_reset' } }
  );

  await auditService.log({
    req,
    actor: user,
    action: 'auth.password_reset',
    resourceType: 'user',
    resourceId: String(user._id),
  });

  return { message: 'Password reset successful' };
}

export async function createStaffInvitation({ payload, req }) {
  const existingUser = await User.findOne({ email: payload.email }).lean();
  if (existingUser) {
    throw AppError.conflict(
      'A user with this email already exists.',
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  const existingInvite = await StaffInvitation.findOne({
    email: payload.email,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  }).lean();

  if (existingInvite) {
    throw AppError.conflict(
      'An active pending invitation already exists for this email.',
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  const rawToken = generateOpaqueToken(32);
  const invitation = await StaffInvitation.create({
    email: payload.email,
    role: payload.role,
    department: payload.department || '',
    tokenHash: hashToken(rawToken),
    status: 'pending',
    invitedBy: req.user.id,
    expiresAt: new Date(Date.now() + INVITE_TTL_MS),
  });

  const inviteUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/accept-invite?token=${encodeURIComponent(rawToken)}`;
  await sendStaffInvitationEmail({
    to: payload.email,
    role: payload.role,
    department: payload.department || '',
    inviteUrl,
  });

  await auditService.log({
    req,
    action: 'staff.invited',
    resourceType: 'invitation',
    resourceId: String(invitation._id),
    metadata: { email: payload.email, role: payload.role, department: payload.department || '' },
  });

  return {
    invitation: serializeInvitation(invitation),
  };
}

export async function listStaffInvitations(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};
  if (query.status) filter.status = query.status;

  const [docs, total] = await Promise.all([
    StaffInvitation.find(filter)
      .populate('invitedBy', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StaffInvitation.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeInvitation),
    meta: { page, limit, total },
  };
}

export async function revokeStaffInvitation({ invitationId, req }) {
  const invitation = await StaffInvitation.findById(invitationId);
  if (!invitation) {
    throw AppError.notFound('Invitation not found');
  }
  if (invitation.status !== 'pending') {
    throw AppError.badRequest(
      `Cannot revoke an invitation with status "${invitation.status}".`,
      ERROR_CODES.INVALID_STATE_TRANSITION
    );
  }

  invitation.status = 'revoked';
  invitation.revokedBy = req.user.id;
  invitation.revokedAt = new Date();
  await invitation.save();

  await auditService.log({
    req,
    action: 'staff.invite_revoked',
    resourceType: 'invitation',
    resourceId: String(invitation._id),
    metadata: { email: invitation.email, role: invitation.role },
  });

  return { invitation: serializeInvitation(invitation) };
}

export async function acceptStaffInvitation({ payload, req }) {
  const tokenHash = hashToken(payload.token);
  const invitation = await StaffInvitation.findOne({ tokenHash });

  if (!invitation || invitation.status !== 'pending') {
    throw AppError.badRequest('Invitation token is invalid or no longer active.');
  }

  if (invitation.expiresAt.getTime() <= Date.now()) {
    invitation.status = 'expired';
    await invitation.save();
    throw AppError.badRequest('Invitation has expired.');
  }

  const existingUser = await User.findOne({ email: invitation.email }).lean();
  if (existingUser) {
    throw AppError.conflict(
      'An account with this email already exists.',
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  const passwordHash = await bcrypt.hash(payload.password, BCRYPT_COST);

  const user = await User.create({
    email: invitation.email,
    passwordHash,
    firstName: payload.firstName,
    lastName: payload.lastName,
    role: invitation.role,
    department: invitation.department || '',
    status: USER_STATUSES.ACTIVE,
    isEmailVerified: true,
    timezone: payload.timezone || 'UTC',
    createdBy: invitation.invitedBy,
  });

  invitation.status = 'accepted';
  invitation.acceptedBy = user._id;
  invitation.acceptedAt = new Date();
  await invitation.save();

  const session = await issueSessionTokens({ user, req });

  await auditService.log({
    req,
    actor: user,
    action: 'staff.invite_accepted',
    resourceType: 'invitation',
    resourceId: String(invitation._id),
    metadata: { role: invitation.role, userId: String(user._id) },
  });

  return {
    user: serializeUser(user),
    accessToken: session.accessToken,
    rawRefreshToken: session.rawRefreshToken,
  };
}
