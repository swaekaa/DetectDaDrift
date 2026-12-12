import AuditLog from '../models/AuditLog.js';

/**
 * Persist an immutable audit event. Failures are logged but do not mask primary operations
 * unless explicitly awaited in critical paths.
 */
export async function recordAuditLog({
  userId,
  projectId = null,
  action,
  entityType,
  entityId,
  metadata = {},
}) {
  return AuditLog.create({
    userId,
    projectId,
    action,
    entityType,
    entityId,
    metadata,
  });
}

export async function listAuditLogs({ userId, projectId = null, action, page = 1, limit = 30 }) {
  const filter = { userId };
  if (projectId) {
    filter.projectId = projectId;
  }
  if (action) {
    filter.action = action;
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('projectId', 'name provider environment')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

