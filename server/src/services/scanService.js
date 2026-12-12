import mongoose from 'mongoose';
import Scan from '../models/Scan.js';
import Snapshot from '../models/Snapshot.js';
import Project from '../models/Project.js';
import DriftFinding from '../models/DriftFinding.js';
import { AppError } from '../utils/AppError.js';
import { analyzeDrift } from './drift/index.js';
import { recordAuditLog } from './auditService.js';
import { buildScanReport } from './reporting/reportExporter.js';

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

async function assertScanOwnership(scanId, userId) {
  if (!scanId || !mongoose.Types.ObjectId.isValid(scanId)) {
    throw new AppError('Invalid scan ID', 400, 'BAD_REQUEST');
  }

  const scan = await Scan.findById(scanId).lean();
  if (!scan) {
    throw new AppError('Scan not found', 404, 'NOT_FOUND');
  }

  const project = await Project.findById(scan.projectId).lean();
  if (!project) {
    throw new AppError('Associated project not found', 404, 'NOT_FOUND');
  }

  if (project.owner.toString() !== userId.toString()) {
    throw new AppError('Not authorized to access this scan', 403, 'FORBIDDEN');
  }

  return { scan, project };
}

export async function runScan({ projectId, userId, desiredSnapshotId, observedSnapshotId }) {
  const [desiredSnapshot, observedSnapshot] = await Promise.all([
    Snapshot.findOne({ _id: desiredSnapshotId, projectId }).lean(),
    Snapshot.findOne({ _id: observedSnapshotId, projectId }).lean(),
  ]);

  if (!desiredSnapshot) {
    throw new AppError('Desired snapshot not found in this project', 404, 'NOT_FOUND');
  }
  if (!observedSnapshot) {
    throw new AppError('Observed snapshot not found in this project', 404, 'NOT_FOUND');
  }

  const startedAt = new Date();
  const scan = await Scan.create({
    projectId,
    triggeredBy: userId,
    desiredSnapshotId,
    observedSnapshotId,
    status: 'processing',
    startedAt,
  });

  await recordAuditLog({
    userId,
    projectId,
    action: 'SCAN_INITIATED',
    entityType: 'scan',
    entityId: scan._id,
    metadata: {
      desiredVersion: desiredSnapshot.version,
      observedVersion: observedSnapshot.version,
    },
  });

  try {
    const { findings, summary } = analyzeDrift(
      desiredSnapshot.normalizedConfiguration,
      observedSnapshot.normalizedConfiguration
    );

    if (findings.length > 0) {
      await DriftFinding.insertMany(
        findings.map((f) => ({
          ...f,
          scanId: scan._id,
          projectId,
        }))
      );
    }

    const completedAt = new Date();
    const durationMs = Math.max(0, completedAt.getTime() - startedAt.getTime());

    const updatedScan = await Scan.findByIdAndUpdate(
      scan._id,
      {
        $set: {
          status: 'completed',
          summary,
          completedAt,
          durationMs,
        },
      },
      { new: true }
    ).lean();

    await recordAuditLog({
      userId,
      projectId,
      action: 'SCAN_COMPLETED',
      entityType: 'scan',
      entityId: scan._id,
      metadata: {
        totalFindings: summary.totalFindings,
        critical: summary.bySeverity.critical,
        high: summary.bySeverity.high,
      },
    });

    return updatedScan;
  } catch (err) {
    const completedAt = new Date();
    await Scan.findByIdAndUpdate(scan._id, {
      $set: {
        status: 'failed',
        error: err.message || 'Drift scan failed',
        completedAt,
        durationMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
      },
    });

    await recordAuditLog({
      userId,
      projectId,
      action: 'SCAN_FAILED',
      entityType: 'scan',
      entityId: scan._id,
      metadata: { error: err.message || 'Drift scan failed' },
    });

    throw err;
  }
}

export async function listProjectScans(projectId, { page = 1, limit = 20 }) {
  const filter = { projectId };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Scan.find(filter)
      .populate('desiredSnapshotId', 'version label sourceType ingestionOrigin createdAt')
      .populate('observedSnapshotId', 'version label sourceType ingestionOrigin createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Scan.countDocuments(filter),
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

export async function listUserScans(userId, { page = 1, limit = 20 }) {
  const filter = { triggeredBy: userId };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Scan.find(filter)
      .populate('projectId', 'name provider environment')
      .populate('desiredSnapshotId', 'version label sourceType')
      .populate('observedSnapshotId', 'version label sourceType')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Scan.countDocuments(filter),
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

export async function getScanByIdForUser(scanId, userId) {
  await assertScanOwnership(scanId, userId);

  return Scan.findById(scanId)
    .populate('projectId', 'name provider environment')
    .populate('desiredSnapshotId', 'version label sourceType ingestionOrigin format contentHash resourceCount createdAt')
    .populate('observedSnapshotId', 'version label sourceType ingestionOrigin format contentHash resourceCount createdAt')
    .lean();
}

export async function listScanFindingsForUser(
  scanId,
  userId,
  { severity, changeType, status, resourceId, page = 1, limit = 25 }
) {
  await assertScanOwnership(scanId, userId);

  const filter = { scanId };
  if (severity) filter.severity = severity;
  if (changeType) filter.changeType = changeType;
  if (status) filter.status = status;
  if (resourceId) filter.resourceId = { $regex: resourceId, $options: 'i' };

  const allMatching = await DriftFinding.find(filter).lean();
  allMatching.sort((a, b) => {
    const rankDiff = (SEVERITY_RANK[a.severity] ?? 99) - (SEVERITY_RANK[b.severity] ?? 99);
    if (rankDiff !== 0) return rankDiff;
    const resDiff = a.resourceId.localeCompare(b.resourceId);
    if (resDiff !== 0) return resDiff;
    return a.attributePath.localeCompare(b.attributePath);
  });

  const total = allMatching.length;
  const start = (page - 1) * limit;
  const items = allMatching.slice(start, start + limit);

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

export async function updateFindingStatusForUser(findingId, userId, status) {
  if (!findingId || !mongoose.Types.ObjectId.isValid(findingId)) {
    throw new AppError('Invalid finding ID', 400, 'BAD_REQUEST');
  }

  const finding = await DriftFinding.findById(findingId).lean();
  if (!finding) {
    throw new AppError('Finding not found', 404, 'NOT_FOUND');
  }

  const project = await Project.findById(finding.projectId).select('owner').lean();
  if (!project) {
    throw new AppError('Associated project not found', 404, 'NOT_FOUND');
  }

  if (project.owner.toString() !== userId.toString()) {
    throw new AppError('Not authorized to modify this finding', 403, 'FORBIDDEN');
  }

  const updated = await DriftFinding.findByIdAndUpdate(
    findingId,
    { $set: { status } },
    { new: true, runValidators: true }
  ).lean();

  await recordAuditLog({
    userId,
    projectId: finding.projectId,
    action: 'FINDING_STATUS_UPDATED',
    entityType: 'finding',
    entityId: finding._id,
    metadata: {
      previousStatus: finding.status,
      newStatus: status,
      resourceId: finding.resourceId,
      attributePath: finding.attributePath,
    },
  });

  return updated;
}

export async function exportScanReportForUser(scanId, userId, format = 'json') {
  const { scan, project } = await assertScanOwnership(scanId, userId);

  const [desiredSnapshot, observedSnapshot, findings] = await Promise.all([
    Snapshot.findById(scan.desiredSnapshotId).select('-normalizedConfiguration').lean(),
    Snapshot.findById(scan.observedSnapshotId).select('-normalizedConfiguration').lean(),
    DriftFinding.find({ scanId }).lean(),
  ]);

  findings.sort((a, b) => {
    const rankDiff = (SEVERITY_RANK[a.severity] ?? 99) - (SEVERITY_RANK[b.severity] ?? 99);
    if (rankDiff !== 0) return rankDiff;
    return a.resourceId.localeCompare(b.resourceId);
  });

  await recordAuditLog({
    userId,
    projectId: project._id,
    action: 'REPORT_EXPORTED',
    entityType: 'scan',
    entityId: scan._id,
    metadata: { format },
  });

  return buildScanReport({
    project,
    scan,
    desiredSnapshot,
    observedSnapshot,
    findings,
    format,
  });
}

