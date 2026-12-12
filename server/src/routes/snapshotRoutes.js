import { Router } from 'express';
import { getSnapshot } from '../controllers/snapshotController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);
router.get('/:snapshotId', getSnapshot);

export default router;

