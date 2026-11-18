import { Router } from 'express';
import {
  listUsersController,
  getUserController,
  createUserController,
  updateUserController,
  deleteUserController,
} from '../controllers/user.controller';
import { createUserValidation, updateUserValidation } from '../controllers/user.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', requirePermission('users:read'), listUsersController);
router.get('/:id', requirePermission('users:read'), getUserController);
router.post('/', requirePermission('users:create'), createUserValidation, validate, createUserController);
router.patch('/:id', requirePermission('users:update'), updateUserValidation, validate, updateUserController);
router.delete('/:id', requirePermission('users:delete'), deleteUserController);

export default router;