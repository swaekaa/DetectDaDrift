import { Router } from 'express';
import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { ownershipMiddleware } from '../middleware/ownershipMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createProjectSchema, updateProjectSchema } from '../validators/projectValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', listProjects);
router.post('/', validate(createProjectSchema), createProject);
router.get('/:projectId', ownershipMiddleware, getProject);
router.patch('/:projectId', ownershipMiddleware, validate(updateProjectSchema), updateProject);
router.delete('/:projectId', ownershipMiddleware, deleteProject);

export default router;
