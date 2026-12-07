import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { getTicketById } from '../services/ticket.service';
import { getTicketAttachment, saveTicketAttachment } from '../services/attachment.service';

function canAccessTicket(req: AuthenticatedRequest, requesterId: string) {
  if (!req.user) return false;
  const isSupport = req.user.roles.some(role => role === 'SUPORTE' || role === 'ADMINISTRADOR');
  return isSupport || requesterId === req.user.userId;
}

export async function uploadTicketAttachment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Não autenticado');
    if (!req.file) throw new AppError(400, 'Selecione um arquivo para anexar');

    const ticket = await getTicketById(req.params.id);
    if (!ticket) throw new AppError(404, 'Chamado não encontrado');
    if (!canAccessTicket(req, ticket.requesterId)) throw new AppError(403, 'Acesso negado');

    const attachment = await saveTicketAttachment(ticket.id, req.user.userId, req.file);
    return res.status(201).json(attachment);
  } catch (error) {
    return next(error);
  }
}

export async function downloadTicketAttachment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Não autenticado');
    const result = await getTicketAttachment(req.params.id, req.params.attachmentId);
    if (!result) throw new AppError(404, 'Anexo não encontrado');
    if (!canAccessTicket(req, result.attachment.ticket.requesterId)) throw new AppError(403, 'Acesso negado');

    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.download(result.storagePath, result.attachment.fileName, error => {
      if (error && !res.headersSent) next(error);
    });
  } catch (error) {
    return next(error);
  }
}
