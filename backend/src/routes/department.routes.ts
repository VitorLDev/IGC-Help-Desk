import { Router } from 'express';
import {
  listDepartmentsController,
  getDepartmentController,
  createDepartmentController,
  updateDepartmentController,
  deleteDepartmentController,
} from '../controllers/department.controller';
import { createDepartmentValidation, updateDepartmentValidation } from '../controllers/department.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', requirePermission('departments:read'), listDepartmentsController);
router.get('/:id', requirePermission('departments:read'), getDepartmentController);
router.post('/', requirePermission('departments:create'), createDepartmentValidation, validate, createDepartmentController);
router.patch('/:id', requirePermission('departments:update'), updateDepartmentValidation, validate, updateDepartmentController);
router.delete('/:id', requirePermission('departments:delete'), deleteDepartmentController);

export default router;