import { User } from './user.model.js';
import { RefreshToken } from '../auth/models/refreshToken.model.js';
import { auditService } from '../audit/audit.service.js';
import { AppError } from '../../utils/AppError.js';
import { ROLES, STAFF_ROLES, USER_STATUSES } from '../../utils/constants.js';
import { parsePagination } from '../../utils/pagination.js';

export function serializeUser(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    email: doc.email,
    firstName: doc.firstName,
    lastName: doc.lastName,
    role: doc.role,
    status: doc.status,
    isEmailVerified: Boolean(doc.isEmailVerified),
    department: doc.department || '',
    jobTitle: doc.jobTitle || '',
    phone: doc.phone || '',
    timezone: doc.timezone || 'UTC',
    lastLoginAt: doc.lastLoginAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function getUserById(userId) {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw AppError.notFound('User not found');
  }
  return serializeUser(user);
}

export async function updateMe(userId, payload) {
  const allowed = {};
  for (const field of ['firstName', 'lastName', 'phone', 'timezone', 'jobTitle', 'department']) {
    if (payload[field] !== undefined) {
      allowed[field] = payload[field];
    }
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: allowed },
    { new: true, runValidators: true }
  ).lean();

  if (!user) {
    throw AppError.notFound('User not found');
  }
  return serializeUser(user);
}

export async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};

  if (query.role) filter.role = query.role;
  if (query.status) filter.status = query.status;
  if (query.q) {
    const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }, { department: regex }];
  }

  const [docs, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeUser),
    meta: { page, limit, total },
  };
}

export async function getStaffOptions(query = {}) {
  const filter = {
    role: query.role ? query.role : { $in: STAFF_ROLES },
    status: USER_STATUSES.ACTIVE,
  };

  const docs = await User.find(filter)
    .select('_id firstName lastName email role department')
    .sort({ firstName: 1, lastName: 1 })
    .lean();

  return docs.map((u) => ({
    id: String(u._id),
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    role: u.role,
    department: u.department || '',
  }));
}

export async function changeUserRole({ targetUserId, newRole, req }) {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw AppError.notFound('User not found');
  }

  const previousRole = user.role;
  if (previousRole === newRole) {
    return serializeUser(user);
  }

  if (
    previousRole === ROLES.ADMIN &&
    newRole !== ROLES.ADMIN &&
    user.status === USER_STATUSES.ACTIVE
  ) {
    const activeAdminCount = await User.countDocuments({
      role: ROLES.ADMIN,
      status: USER_STATUSES.ACTIVE,
    });
    if (activeAdminCount <= 1) {
      throw AppError.badRequest('Cannot demote the last active administrator.');
    }
  }

  user.role = newRole;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revocationReason: 'admin_revoked' } }
  );

  await auditService.log({
    req,
    action: 'user.role_changed',
    resourceType: 'user',
    resourceId: String(user._id),
    metadata: { previousRole, newRole },
  });

  return serializeUser(user);
}

export async function changeUserStatus({ targetUserId, newStatus, req }) {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw AppError.notFound('User not found');
  }

  const previousStatus = user.status;
  if (previousStatus === newStatus) {
    return serializeUser(user);
  }

  if (
    user.role === ROLES.ADMIN &&
    previousStatus === USER_STATUSES.ACTIVE &&
    newStatus !== USER_STATUSES.ACTIVE
  ) {
    const activeAdminCount = await User.countDocuments({
      role: ROLES.ADMIN,
      status: USER_STATUSES.ACTIVE,
    });
    if (activeAdminCount <= 1) {
      throw AppError.badRequest('Cannot suspend or deactivate the last active administrator.');
    }
  }

  user.status = newStatus;
  if (newStatus !== USER_STATUSES.ACTIVE) {
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  }
  await user.save();

  if (newStatus !== USER_STATUSES.ACTIVE) {
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revocationReason: 'account_status_changed' } }
    );
  }

  await auditService.log({
    req,
    action: 'user.status_changed',
    resourceType: 'user',
    resourceId: String(user._id),
    metadata: { previousStatus, newStatus },
  });

  return serializeUser(user);
}

export const usersService = {
  serializeUser,
  getUserById,
  updateMe,
  listUsers,
  getStaffOptions,
  changeUserRole,
  changeUserStatus,
};
