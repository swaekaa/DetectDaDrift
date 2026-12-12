import { Router } from 'express';
import { updateFindingStatus } from '../controllers/scanController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { updateFindingStatusSchema } from '../validators/scanValidator.js';

const router = Router();

router.use(authenticate);

router.patch('/:findingId', validate(updateFindingStatusSchema), updateFindingStatus);

export default router;

