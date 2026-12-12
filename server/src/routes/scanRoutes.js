import { Router } from 'express';
import {
  listUserScans,
  getScan,
  listScanFindings,
  exportScanReport,
} from '../controllers/scanController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/', listUserScans);
router.get('/:scanId', getScan);
router.get('/:scanId/findings', listScanFindings);
router.get('/:scanId/export', exportScanReport);

export default router;

