import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, extractTokenFromHeader, JwtPayload } from '../utils/jwt';
import { getUserPermissions } from '../services/rbac.service';
import prisma from '../config/prisma';

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
  userPermissions?: string[];
}

export async function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractTokenFromHeader(req.headers.authorization);

  if (!token) {
    return res.status(401).json({ error: 'Token de autenticação não fornecido' });
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, isActive: true },
  });

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Usuário não encontrado ou inativo' });
  }

  const permissions = await getUserPermissions(payload.userId);

  req.user = payload;
  req.userPermissions = permissions;
  next();
}

export function requirePermission(permission: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.userPermissions || !req.userPermissions.includes(permission)) {
      return res.status(403).json({ error: 'Permissão insuficiente', required: permission });
    }
    next();
  };
}

export function requireAnyPermission(permissions: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.userPermissions || !permissions.some(p => req.userPermissions!.includes(p))) {
      return res.status(403).json({ error: 'Permissão insuficiente', required: permissions });
    }
    next();
  };
}

export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.some(r => req.user!.roles.includes(r))) {
      return res.status(403).json({ error: 'Acesso restrito', requiredRoles: roles });
    }
    next();
  };
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractTokenFromHeader(req.headers.authorization);

  if (token) {
    const payload = verifyAccessToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
}