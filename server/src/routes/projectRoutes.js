import { Router } from 'express';
import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';
import {
  createSnapshot,
  listSnapshots,
} from '../controllers/snapshotController.js';
import {
  createScan,
  listProjectScans,
} from '../controllers/scanController.js';
import { listProjectAuditLogs } from '../controllers/auditController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { ownershipMiddleware } from '../middleware/ownershipMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { snapshotUploadMiddleware } from '../middleware/uploadMiddleware.js';
import { createProjectSchema, updateProjectSchema } from '../validators/projectValidator.js';
import { createSnapshotSchema } from '../validators/snapshotValidator.js';
import { createScanSchema } from '../validators/scanValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', listProjects);
router.post('/', validate(createProjectSchema), createProject);
router.get('/:projectId', ownershipMiddleware, getProject);
router.patch('/:projectId', ownershipMiddleware, validate(updateProjectSchema), updateProject);
router.delete('/:projectId', ownershipMiddleware, deleteProject);

router.post(
  '/:projectId/snapshots',
  ownershipMiddleware,
  snapshotUploadMiddleware,
  validate(createSnapshotSchema),
  createSnapshot
);
router.get('/:projectId/snapshots', ownershipMiddleware, listSnapshots);

router.post(
  '/:projectId/scans',
  ownershipMiddleware,
  validate(createScanSchema),
  createScan
);
router.get('/:projectId/scans', ownershipMiddleware, listProjectScans);
router.get('/:projectId/audit-logs', ownershipMiddleware, listProjectAuditLogs);

export default router;
