import { Request, Response } from 'express';
import { body } from 'express-validator';
import { getRoles, getRoleById, createRole, updateRole, deleteRole, getPermissions, initializeRbac } from '../services/rbac.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const createRoleValidation = [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Nome deve ter entre 2 e 50 caracteres'),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('Descrição muito longa'),
  body('permissionIds').isArray({ min: 1 }).withMessage('Pelo menos uma permissão é obrigatória'),
  body('permissionIds.*').isString().isLength({ min: 1, max: 32 }).withMessage('Permissão inválida'),
];

export const updateRoleValidation = [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Nome deve ter entre 2 e 50 caracteres'),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('Descrição muito longa'),
  body('permissionIds').optional().isArray().withMessage('Permissões deve ser um array'),
  body('permissionIds.*').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Permissão inválida'),
];

export async function listRolesController(req: AuthenticatedRequest, res: Response) {
  const roles = await getRoles();
  return res.json(roles);
}

export async function getRoleController(req: AuthenticatedRequest, res: Response) {
  const role = await getRoleById(req.params.id);
  if (!role) return res.status(404).json({ error: 'Role não encontrada' });
  return res.json(role);
}

export async function createRoleController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const role = await createRole(req.body, req.user.userId);
  return res.status(201).json(role);
}

export async function updateRoleController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const role = await updateRole(req.params.id, req.body, req.user.userId);
  if (!role) return res.status(404).json({ error: 'Role não encontrada' });
  return res.json(role);
}

export async function deleteRoleController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  try {
    await deleteRole(req.params.id, req.user.userId);
    return res.json({ message: 'Role excluída com sucesso' });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
}

export async function listPermissionsController(req: AuthenticatedRequest, res: Response) {
  const permissions = await getPermissions();
  return res.json(permissions);
}

export async function initializeRbacController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  await initializeRbac();
  return res.json({ message: 'RBAC inicializado com sucesso' });
}