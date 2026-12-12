import { Router } from 'express';
import { getStats, getTrends } from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getStats);
router.get('/trends', getTrends);

export default router;

