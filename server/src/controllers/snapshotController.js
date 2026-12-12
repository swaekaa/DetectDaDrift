import * as snapshotService from '../services/snapshotService.js';
import { listSnapshotsQuerySchema } from '../validators/snapshotValidator.js';
import { AppError } from '../utils/AppError.js';
import { recordAuditLog } from '../services/auditService.js';

export async function createSnapshot(req, res, next) {
  try {
    const snapshot = await snapshotService.createSnapshot({
      projectId: req.project._id,
      userId: req.user._id,
      file: req.file,
      body: req.body,
    });
    await recordAuditLog({
      userId: req.user._id,
      projectId: req.project._id,
      action: 'SNAPSHOT_UPLOADED',
      entityType: 'snapshot',
      entityId: snapshot._id,
      metadata: {
        version: snapshot.version,
        sourceType: snapshot.sourceType,
        format: snapshot.format,
        resourceCount: snapshot.resourceCount,
      },
    });
    res.status(201).json({ success: true, data: snapshot });
  } catch (err) {
    next(err);
  }
}

export async function listSnapshots(req, res, next) {
  try {
    const parsed = listSnapshotsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR', details));
    }

    const result = await snapshotService.listSnapshots(req.project._id, parsed.data);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function getSnapshot(req, res, next) {
  try {
    const snapshot = await snapshotService.getSnapshotByIdForUser(
      req.params.snapshotId,
      req.user._id
    );
    res.status(200).json({ success: true, data: snapshot });
  } catch (err) {
    next(err);
  }
}

