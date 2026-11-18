import { Router } from 'express';
import {
  listNotificationsController,
  markAsReadController,
  markAllAsReadController,
} from '../controllers/notification.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', listNotificationsController);
router.post('/read-all', markAllAsReadController);
router.patch('/:id/read', markAsReadController);

export default router;