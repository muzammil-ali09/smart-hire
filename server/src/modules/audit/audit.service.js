import { AuditLog } from './auditLog.model.js';
import { logger } from '../../services/logger.service.js';
import { parsePagination } from '../../utils/pagination.js';

function sanitizeMetadata(metadata = {}) {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }
  const blocked = new Set([
    'password',
    'newPassword',
    'passwordHash',
    'token',
    'refreshToken',
    'accessToken',
    'rawText',
    'cvText',
    'apiKey',
  ]);
  const safe = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (blocked.has(key)) continue;
    safe[key] = value;
  }
  return safe;
}

export async function log({
  req = null,
  actor = null,
  action,
  resourceType,
  resourceId = null,
  metadata = {},
}) {
  try {
    const resolvedActor = actor || req?.user || null;
    await AuditLog.create({
      actorId: resolvedActor?.id || resolvedActor?._id || null,
      actorEmail: resolvedActor?.email || null,
      actorRole: resolvedActor?.role || null,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : null,
      metadata: sanitizeMetadata(metadata),
      ipAddress: req?.ip ? String(req.ip).slice(0, 64) : null,
      userAgent: req?.headers?.['user-agent']
        ? String(req.headers['user-agent']).slice(0, 512)
        : null,
      requestId: req?.id ? String(req.id).slice(0, 64) : null,
    });
  } catch (error) {
    logger.error({ err: error, action, resourceType, resourceId }, 'Failed to write audit log');
  }
}

export function serializeAuditLog(doc) {
  return {
    id: String(doc._id),
    actorId: doc.actorId ? String(doc.actorId) : null,
    actorEmail: doc.actorEmail || null,
    actorRole: doc.actorRole || null,
    action: doc.action,
    resourceType: doc.resourceType,
    resourceId: doc.resourceId || null,
    metadata: doc.metadata || {},
    ipAddress: doc.ipAddress || null,
    userAgent: doc.userAgent || null,
    requestId: doc.requestId || null,
    createdAt: doc.createdAt,
  };
}

export async function listAuditLogs(query) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 25, maxLimit: 100 });
  const filter = {};

  if (query.action) filter.action = query.action;
  if (query.actorId) filter.actorId = query.actorId;
  if (query.resourceType) filter.resourceType = query.resourceType;
  if (query.resourceId) filter.resourceId = query.resourceId;

  if (query.dateFrom || query.dateTo) {
    filter.createdAt = {};
    if (query.dateFrom) filter.createdAt.$gte = new Date(query.dateFrom);
    if (query.dateTo) filter.createdAt.$lte = new Date(query.dateTo);
  }

  const [docs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeAuditLog),
    meta: { page, limit, total },
  };
}

export const auditService = {
  log,
  listAuditLogs,
  serializeAuditLog,
};
