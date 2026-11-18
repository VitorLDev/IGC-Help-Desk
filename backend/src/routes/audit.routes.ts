import { Router } from 'express';
import { listAuditLogsController } from '../controllers/audit.controller';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', requirePermission('audit:read'), listAuditLogsController);

export default router;