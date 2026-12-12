import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import projectRoutes from './projectRoutes.js';
import snapshotRoutes from './snapshotRoutes.js';
import scanRoutes from './scanRoutes.js';
import findingRoutes from './findingRoutes.js';
import auditRoutes from './auditRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import demoRoutes from './demoRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/snapshots', snapshotRoutes);
router.use('/scans', scanRoutes);
router.use('/findings', findingRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/demo', demoRoutes);

export default router;

