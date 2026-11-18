import { Router } from 'express';
import {
  listCategoriesController,
  getCategoryController,
  createCategoryController,
  updateCategoryController,
  deleteCategoryController,
  listSubcategoriesController,
  createSubcategoryController,
  updateSubcategoryController,
  deleteSubcategoryController,
} from '../controllers/category.controller';
import {
  createCategoryValidation,
  updateCategoryValidation,
  createSubcategoryValidation,
} from '../controllers/category.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', requirePermission('categories:read'), listCategoriesController);
router.get('/:id', requirePermission('categories:read'), getCategoryController);
router.post('/', requirePermission('categories:create'), createCategoryValidation, validate, createCategoryController);
router.patch('/:id', requirePermission('categories:update'), updateCategoryValidation, validate, updateCategoryController);
router.delete('/:id', requirePermission('categories:delete'), deleteCategoryController);

router.get('/:categoryId/subcategories', requirePermission('categories:read'), listSubcategoriesController);
router.post('/:categoryId/subcategories', requirePermission('categories:create'), createSubcategoryValidation, validate, createSubcategoryController);
router.patch('/subcategories/:id', requirePermission('categories:update'), updateCategoryValidation, validate, updateSubcategoryController);
router.delete('/subcategories/:id', requirePermission('categories:delete'), deleteSubcategoryController);

export default router;