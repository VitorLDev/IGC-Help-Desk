import { Router } from 'express';
import {
  listRolesController,
  getRoleController,
  createRoleController,
  updateRoleController,
  deleteRoleController,
  listPermissionsController,
  initializeRbacController,
} from '../controllers/rbac.controller';
import { createRoleValidation, updateRoleValidation } from '../controllers/rbac.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/initialize', requirePermission('roles:create'), initializeRbacController);
router.get('/permissions', requirePermission('permissions:manage'), listPermissionsController);
router.get('/roles', requirePermission('roles:read'), listRolesController);
router.get('/roles/:id', requirePermission('roles:read'), getRoleController);
router.post('/roles', requirePermission('roles:create'), createRoleValidation, validate, createRoleController);
router.patch('/roles/:id', requirePermission('roles:update'), updateRoleValidation, validate, updateRoleController);
router.delete('/roles/:id', requirePermission('roles:delete'), deleteRoleController);

export default router;