import { Request, Response } from 'express';
import { randomBytes, timingSafeEqual } from 'crypto';
import { body } from 'express-validator';
import { authenticateUser, changePassword as changeUserPassword, getUserById } from '../services/user.service';
import { config } from '../config';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import type { JwtPayload } from '../utils/jwt';
import { authenticateEntraCode, getActiveUserForAccessToken, getEntraAuthorizationUrl } from '../services/entra.service';

const entraCookiePath = '/api/auth/entra';
const cookieOptions = {
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: 'lax' as const,
};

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
    path: '/api/auth',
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
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({ accessToken: tokens.accessToken });
}

export async function logout(req: Request, res: Response) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/api/auth',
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

export function getEntraStatus(_req: Request, res: Response) {
  return res.json({ enabled: config.entraId.enabled });
}

export async function startEntraLogin(_req: Request, res: Response) {
  if (!config.entraId.enabled) {
    return res.status(503).json({ error: 'Autenticação Microsoft não está configurada' });
  }

  const state = randomBytes(32).toString('hex');
  const nonce = randomBytes(32).toString('hex');
  const options = { ...cookieOptions, path: entraCookiePath, maxAge: 5 * 60 * 1000 };

  try {
    const url = await getEntraAuthorizationUrl(state, nonce);
    res.cookie('entra_state', state, options);
    res.cookie('entra_nonce', nonce, options);
    return res.redirect(url);
  } catch (error) {
    console.error('Falha ao iniciar autenticação Entra ID:', error);
    return res.status(502).json({ error: 'Não foi possível iniciar o login Microsoft' });
  }
}

export async function completeEntraLogin(req: Request, res: Response) {
  const stateCookie = req.cookies?.entra_state;
  const nonceCookie = req.cookies?.entra_nonce;
  const stateQuery = typeof req.query.state === 'string' ? req.query.state : '';
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const stateMatches = typeof stateCookie === 'string'
    && stateCookie.length === stateQuery.length
    && timingSafeEqual(Buffer.from(stateCookie), Buffer.from(stateQuery));

  res.clearCookie('entra_state', { ...cookieOptions, path: entraCookiePath });
  res.clearCookie('entra_nonce', { ...cookieOptions, path: entraCookiePath });

  if (!stateMatches || !nonceCookie || !code || req.query.error) {
    return res.redirect(new URL('/login?entra=error', config.frontendUrl).toString());
  }

  try {
    const { tokens } = await authenticateEntraCode(code, nonceCookie);
    res.cookie('refreshToken', tokens.refreshToken, {
      ...cookieOptions,
      path: '/api/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.cookie('entra_access_token', tokens.accessToken, {
      ...cookieOptions,
      path: `${entraCookiePath}/session`,
      maxAge: 60 * 1000,
    });
    return res.redirect(new URL('/login?entra=success', config.frontendUrl).toString());
  } catch (error) {
    console.error('Falha ao concluir autenticação Entra ID:', error);
    return res.redirect(new URL('/login?entra=error', config.frontendUrl).toString());
  }
}

export async function exchangeEntraSession(req: Request, res: Response) {
  const expectedOrigin = new URL(config.frontendUrl).origin;
  if (req.get('origin') !== expectedOrigin) {
    return res.status(403).json({ error: 'Origem não autorizada' });
  }

  const token = req.cookies?.entra_access_token;
  res.clearCookie('entra_access_token', { ...cookieOptions, path: `${entraCookiePath}/session` });
  if (typeof token !== 'string') {
    return res.status(401).json({ error: 'Sessão Microsoft expirada; tente entrar novamente' });
  }

  const session = await getActiveUserForAccessToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Sessão Microsoft inválida; tente entrar novamente' });
  }

  return res.json(session);
}