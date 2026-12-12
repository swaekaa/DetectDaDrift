import { Router } from 'express';
import { seedDemo, clearDemo } from '../controllers/demoController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.post('/seed', seedDemo);
router.delete('/seed', clearDemo);

export default router;

