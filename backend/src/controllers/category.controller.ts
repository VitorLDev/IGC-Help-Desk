import { Request, Response } from 'express';
import { body, query } from 'express-validator';
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getSubcategories,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
} from '../services/category.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const createCategoryValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Descrição muito longa'),
];

export const updateCategoryValidation = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Descrição muito longa'),
  body('isActive').optional().isBoolean().withMessage('isActive deve ser booleano'),
];

export const createSubcategoryValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Descrição muito longa'),
];

export async function listCategoriesController(req: AuthenticatedRequest, res: Response) {
  const includeInactive = req.query.includeInactive === 'true';
  const categories = await getCategories(includeInactive);
  return res.json(categories);
}

export async function getCategoryController(req: AuthenticatedRequest, res: Response) {
  const category = await getCategoryById(req.params.id);
  if (!category) return res.status(404).json({ error: 'Categoria não encontrada' });
  return res.json(category);
}

export async function createCategoryController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const category = await createCategory(req.body, req.user.userId);
  return res.status(201).json(category);
}

export async function updateCategoryController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const category = await updateCategory(req.params.id, req.body, req.user.userId);
  if (!category) return res.status(404).json({ error: 'Categoria não encontrada' });
  return res.json(category);
}

export async function deleteCategoryController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  try {
    await deleteCategory(req.params.id, req.user.userId);
    return res.json({ message: 'Categoria excluída com sucesso' });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
}

export async function listSubcategoriesController(req: AuthenticatedRequest, res: Response) {
  const includeInactive = req.query.includeInactive === 'true';
  const subcategories = await getSubcategories(req.params.categoryId, includeInactive);
  return res.json(subcategories);
}

export async function createSubcategoryController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const subcategory = await createSubcategory(req.params.categoryId, req.body, req.user.userId);
  return res.status(201).json(subcategory);
}

export async function updateSubcategoryController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const subcategory = await updateSubcategory(req.params.id, req.body, req.user.userId);
  if (!subcategory) return res.status(404).json({ error: 'Subcategoria não encontrada' });
  return res.json(subcategory);
}

export async function deleteSubcategoryController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  try {
    await deleteSubcategory(req.params.id, req.user.userId);
    return res.json({ message: 'Subcategoria excluída com sucesso' });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
}