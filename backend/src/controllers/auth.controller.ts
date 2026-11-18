import { Request, Response } from 'express';
import { body } from 'express-validator';
import { authenticateUser, changePassword as changeUserPassword, getUserById } from '../services/user.service';
import { config } from '../config';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import type { JwtPayload } from '../utils/jwt';

export const loginValidation = [
  body('email').isEmail().withMessage('E-mail inválido').normalizeEmail(),
  body('password').notEmpty().withMessage('Senha é obrigatória'),
];

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;

  const result = await authenticateUser(email, password);
  if (!result) {
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }

  const { user, tokens } = result;

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({ user, accessToken: tokens.accessToken });
}

export async function me(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Não autenticado' });
  }

  const user = await getUserById(req.user.userId);
  if (!user) {
    return res.status(404).json({ error: 'Usuário não encontrado' });
  }

  return res.json(user);
}

export async function refreshToken(req: Request, res: Response) {
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token não fornecido' });
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload || payload.type !== 'refresh') {
    return res.status(401).json({ error: 'Refresh token inválido' });
  }

  const user = await getUserById(payload.userId);
  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Usuário não encontrado ou inativo' });
  }

  const roles = user.userRoles.map(ur => ur.role.name);
  const permissions = user.userRoles.flatMap(ur => ur.role.permissions.map(rp => rp.permission.name));

  const newPayload: JwtPayload = {
    userId: user.id,
    email: user.email,
    roles,
    permissions,
  };

  const tokens = generateTokens(newPayload);

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({ accessToken: tokens.accessToken });
}

export async function logout(req: Request, res: Response) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
  });
  return res.json({ message: 'Logout realizado com sucesso' });
}

export const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Senha atual é obrigatória'),
  body('newPassword').isLength({ min: 8 }).withMessage('Nova senha deve ter pelo menos 8 caracteres'),
];

export async function changePassword(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Não autenticado' });
  }

  const { currentPassword, newPassword } = req.body;
  const success = await changeUserPassword(req.user.userId, currentPassword, newPassword);

  if (!success) {
    return res.status(400).json({ error: 'Senha atual incorreta' });
  }

  return res.json({ message: 'Senha alterada com sucesso' });
}