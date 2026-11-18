import { Request, Response } from 'express';
import { body, query } from 'express-validator';
import { getDepartments, getDepartmentById, createDepartment, updateDepartment, deleteDepartment } from '../services/department.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const createDepartmentValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Descrição muito longa'),
];

export const updateDepartmentValidation = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Descrição muito longa'),
  body('isActive').optional().isBoolean().withMessage('isActive deve ser booleano'),
];

export async function listDepartmentsController(req: AuthenticatedRequest, res: Response) {
  const includeInactive = req.query.includeInactive === 'true';
  const departments = await getDepartments(includeInactive);
  return res.json(departments);
}

export async function getDepartmentController(req: AuthenticatedRequest, res: Response) {
  const department = await getDepartmentById(req.params.id);
  if (!department) return res.status(404).json({ error: 'Departamento não encontrado' });
  return res.json(department);
}

export async function createDepartmentController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const department = await createDepartment(req.body, req.user.userId);
  return res.status(201).json(department);
}

export async function updateDepartmentController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const department = await updateDepartment(req.params.id, req.body, req.user.userId);
  if (!department) return res.status(404).json({ error: 'Departamento não encontrado' });
  return res.json(department);
}

export async function deleteDepartmentController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  try {
    await deleteDepartment(req.params.id, req.user.userId);
    return res.json({ message: 'Departamento excluído com sucesso' });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
}