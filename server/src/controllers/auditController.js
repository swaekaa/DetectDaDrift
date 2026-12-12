import { z } from 'zod';
import { listAuditLogs } from '../services/auditService.js';
import { AUDIT_ACTIONS } from '../models/AuditLog.js';
import { AppError } from '../utils/AppError.js';

const auditQuerySchema = z.object({
  action: z.enum(AUDIT_ACTIONS).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export async function listProjectAuditLogs(req, res, next) {
  try {
    const parsed = auditQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return next(new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR'));
    }

    const result = await listAuditLogs({
      userId: req.user._id,
      projectId: req.project._id,
      ...parsed.data,
    });

    res.status(200).json({
      success: true,
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function listUserAuditLogs(req, res, next) {
  try {
    const parsed = auditQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return next(new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR'));
    }

    const result = await listAuditLogs({
      userId: req.user._id,
      ...parsed.data,
    });

    res.status(200).json({
      success: true,
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

