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
import { authenticate } from '../middleware/authMiddleware.js';
import { ownershipMiddleware } from '../middleware/ownershipMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { snapshotUploadMiddleware } from '../middleware/uploadMiddleware.js';
import { createProjectSchema, updateProjectSchema } from '../validators/projectValidator.js';
import { createSnapshotSchema } from '../validators/snapshotValidator.js';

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

export default router;
