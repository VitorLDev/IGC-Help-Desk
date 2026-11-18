import { Request, Response } from 'express';
import { query } from 'express-validator';
import { getAuditLogs } from '../services/audit.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export async function listAuditLogsController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const filters = {
    userId: req.query.userId as string,
    entity: req.query.entity as string,
    entityId: req.query.entityId as string,
    action: req.query.action as string,
    startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
    endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
    page: parseInt(req.query.page as string) || 1,
    limit: parseInt(req.query.limit as string) || 50,
  };

  const result = await getAuditLogs(filters);
  return res.json(result);
}