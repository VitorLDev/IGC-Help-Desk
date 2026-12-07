import { Router } from 'express';
import { getExecutiveDashboardController } from '../controllers/report.controller';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/async-handler.middleware';

const router = Router();

router.use(authMiddleware);
router.get('/executive', requirePermission('reports:read'), asyncHandler(getExecutiveDashboardController));

export default router;
