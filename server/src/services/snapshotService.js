import path from 'path';
import mongoose from 'mongoose';
import Snapshot from '../models/Snapshot.js';
import Project from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { parseAndNormalizeConfiguration } from './parser/index.js';
import { MAX_SNAPSHOT_FILE_BYTES } from '../middleware/uploadMiddleware.js';

function inferFormat(explicitFormat, filename, rawContent) {
  if (explicitFormat) {
    return explicitFormat;
  }

  if (filename) {
    const lower = filename.toLowerCase();
    if (lower.endsWith('.tf')) return 'hcl';
    if (lower.endsWith('.tf.json') || lower.endsWith('.json')) return 'tf_json';
  }

  if (typeof rawContent === 'object' && rawContent !== null) {
    return Array.isArray(rawContent.resources) ? 'canonical_json' : 'tf_json';
  }

  if (typeof rawContent === 'string' && rawContent.trim().startsWith('{')) {
    return 'tf_json';
  }

  return 'hcl';
}

function inferOrigin(explicitOrigin, hasFile, format, sourceType) {
  if (explicitOrigin) return explicitOrigin;
  if (hasFile) {
    return format === 'hcl' ? 'uploaded_hcl' : 'uploaded_json';
  }
  if (sourceType === 'observed') {
    return format === 'hcl' ? 'pasted_hcl' : 'simulated_observed';
  }
  return format === 'hcl' ? 'pasted_hcl' : 'pasted_json';
}

export async function createSnapshot({ projectId, userId, file, body }) {
  const hasFile = Boolean(file);
  const hasBodyContent = body.content !== undefined && body.content !== null;

  if (!hasFile && !hasBodyContent) {
    throw new AppError(
      'Configuration content or a .tf / .json file is required',
      400,
      'VALIDATION_ERROR',
      [{ path: 'content', message: 'Provide either an uploaded file or configuration content' }]
    );
  }

  const originalFilename = hasFile ? path.basename(file.originalname || '') : '';
  const rawContent = hasFile ? file.buffer.toString('utf8') : body.content;
  const serializedForSize =
    typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent);
  const rawSizeBytes = hasFile
    ? file.size
    : Buffer.byteLength(serializedForSize, 'utf8');

  if (rawSizeBytes > MAX_SNAPSHOT_FILE_BYTES) {
    throw new AppError(
      `Configuration exceeds maximum size of ${MAX_SNAPSHOT_FILE_BYTES / (1024 * 1024)} MB`,
      400,
      'PAYLOAD_TOO_LARGE'
    );
  }

  const format = inferFormat(body.format, originalFilename, rawContent);
  const ingestionOrigin = inferOrigin(body.ingestionOrigin, hasFile, format, body.sourceType);

  const { normalizedConfiguration, contentHash, resourceCount, parseWarnings } =
    await parseAndNormalizeConfiguration({
      content: rawContent,
      format,
      filename: originalFilename || 'main.tf',
    });

  // Allocate monotonically increasing immutable version per project (with single retry on race)
  for (let attempt = 0; attempt < 2; attempt++) {
    const latest = await Snapshot.findOne({ projectId })
      .sort({ version: -1 })
      .select('version')
      .lean();
    const nextVersion = (latest?.version || 0) + 1;

    try {
      const snapshot = await Snapshot.create({
        projectId,
        createdBy: userId,
        version: nextVersion,
        label: body.label || '',
        sourceType: body.sourceType,
        ingestionOrigin,
        format,
        originalFilename,
        rawSizeBytes,
        contentHash,
        normalizedConfiguration,
        resourceCount,
        parseWarnings,
      });

      return snapshot.toObject();
    } catch (err) {
      if (err && err.code === 11000 && attempt === 0) {
        continue;
      }
      throw err;
    }
  }
}

export async function listSnapshots(projectId, { sourceType, page = 1, limit = 20 }) {
  const filter = { projectId };
  if (sourceType) {
    filter.sourceType = sourceType;
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Snapshot.find(filter)
      .select('-normalizedConfiguration')
      .sort({ version: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Snapshot.countDocuments(filter),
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

export async function getSnapshotByIdForUser(snapshotId, userId) {
  if (!snapshotId || !mongoose.Types.ObjectId.isValid(snapshotId)) {
    throw new AppError('Invalid snapshot ID', 400, 'BAD_REQUEST');
  }

  const snapshot = await Snapshot.findById(snapshotId).lean();
  if (!snapshot) {
    throw new AppError('Snapshot not found', 404, 'NOT_FOUND');
  }

  const project = await Project.findById(snapshot.projectId).select('owner').lean();
  if (!project) {
    throw new AppError('Associated project not found', 404, 'NOT_FOUND');
  }

  if (project.owner.toString() !== userId.toString()) {
    throw new AppError('Not authorized to access this snapshot', 403, 'FORBIDDEN');
  }

  return snapshot;
}

