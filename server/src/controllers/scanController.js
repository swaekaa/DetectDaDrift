import * as scanService from '../services/scanService.js';
import {
  listScansQuerySchema,
  listFindingsQuerySchema,
  exportScanQuerySchema,
} from '../validators/scanValidator.js';
import { AppError } from '../utils/AppError.js';

function parseQuery(schema, query, next) {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    next(new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR', details));
    return null;
  }
  return parsed.data;
}

export async function createScan(req, res, next) {
  try {
    const scan = await scanService.runScan({
      projectId: req.project._id,
      userId: req.user._id,
      desiredSnapshotId: req.body.desiredSnapshotId,
      observedSnapshotId: req.body.observedSnapshotId,
    });
    res.status(201).json({ success: true, data: scan });
  } catch (err) {
    next(err);
  }
}

export async function listProjectScans(req, res, next) {
  try {
    const query = parseQuery(listScansQuerySchema, req.query, next);
    if (!query) return;

    const result = await scanService.listProjectScans(req.project._id, query);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function listUserScans(req, res, next) {
  try {
    const query = parseQuery(listScansQuerySchema, req.query, next);
    if (!query) return;

    const result = await scanService.listUserScans(req.user._id, query);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function getScan(req, res, next) {
  try {
    const scan = await scanService.getScanByIdForUser(req.params.scanId, req.user._id);
    res.status(200).json({ success: true, data: scan });
  } catch (err) {
    next(err);
  }
}

export async function listScanFindings(req, res, next) {
  try {
    const query = parseQuery(listFindingsQuerySchema, req.query, next);
    if (!query) return;

    const result = await scanService.listScanFindingsForUser(
      req.params.scanId,
      req.user._id,
      query
    );
    res.status(200).json({
      success: true,
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateFindingStatus(req, res, next) {
  try {
    const updated = await scanService.updateFindingStatusForUser(
      req.params.findingId,
      req.user._id,
      req.body.status
    );
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function exportScanReport(req, res, next) {
  try {
    const query = parseQuery(exportScanQuerySchema, req.query, next);
    if (!query) return;

    const report = await scanService.exportScanReportForUser(
      req.params.scanId,
      req.user._id,
      query.format
    );

    res.setHeader('Content-Type', report.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${report.filename}"`);
    res.status(200).send(report.body);
  } catch (err) {
    next(err);
  }
}

