import { Request, Response } from 'express';
import { body, query } from 'express-validator';
import { createUser, updateUser, getUsers, getUserById, deleteUser } from '../services/user.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const createUserValidation = [
  body('email').isEmail().withMessage('E-mail inválido').normalizeEmail(),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('password').optional().isLength({ min: 8 }).withMessage('Senha deve ter pelo menos 8 caracteres'),
  body('roleIds').isArray({ min: 1 }).withMessage('Pelo menos uma role é obrigatória'),
  body('roleIds.*').isString().isLength({ min: 1, max: 32 }).withMessage('Role inválida'),
  body('departmentId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Departamento inválido'),
];

export const updateUserValidation = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('email').optional().isEmail().withMessage('E-mail inválido').normalizeEmail(),
  body('roleIds').optional().isArray().withMessage('Roles deve ser um array'),
  body('roleIds.*').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Role inválida'),
  body('departmentId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Departamento inválido'),
  body('isActive').optional().isBoolean().withMessage('isActive deve ser booleano'),
];

export async function listUsersController(req: AuthenticatedRequest, res: Response) {
  const filters = {
    search: req.query.search as string,
    roleId: req.query.roleId as string,
    departmentId: req.query.departmentId as string,
    isActive: req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined,
    page: parseInt(req.query.page as string) || 1,
    limit: parseInt(req.query.limit as string) || 20,
  };

  const result = await getUsers(filters);
  return res.json(result);
}

export async function getUserController(req: AuthenticatedRequest, res: Response) {
  const user = await getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
  return res.json(user);
}

export async function createUserController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const user = await createUser(req.body, req.user.userId);
  return res.status(201).json(user);
}

export async function updateUserController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const user = await updateUser(req.params.id, req.body, req.user.userId);
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
  return res.json(user);
}

export async function deleteUserController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  if (req.params.id === req.user.userId) {
    return res.status(400).json({ error: 'Não é possível excluir a si mesmo' });
  }

  await deleteUser(req.params.id, req.user.userId);
  return res.json({ message: 'Usuário excluído com sucesso' });
}