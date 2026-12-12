import { Router } from 'express';
import { listUserAuditLogs } from '../controllers/auditController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);
router.get('/', listUserAuditLogs);

export default router;

