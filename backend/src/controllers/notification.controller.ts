import { Request, Response } from 'express';
import { query } from 'express-validator';
import { getUserNotifications, markAsRead, markAllAsRead } from '../services/notification.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export async function listNotificationsController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const filters = {
    isRead: req.query.isRead === 'true' ? true : req.query.isRead === 'false' ? false : undefined,
    page: parseInt(req.query.page as string) || 1,
    limit: parseInt(req.query.limit as string) || 20,
  };

  const result = await getUserNotifications(req.user.userId, filters);
  return res.json(result);
}

export async function markAsReadController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const notification = await markAsRead(req.params.id, req.user.userId);
  if (!notification) return res.status(404).json({ error: 'Notificação não encontrada' });
  return res.json(notification);
}

export async function markAllAsReadController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  await markAllAsRead(req.user.userId);
  return res.json({ message: 'Todas as notificações marcadas como lidas' });
}