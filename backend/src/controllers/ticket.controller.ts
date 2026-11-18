import { Request, Response } from 'express';
import { body, query, param } from 'express-validator';
import {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  addMessage,
  getDashboardStats,
  getTicketStats,
} from '../services/ticket.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { createNotification, NotificationType } from '../services/notification.service';

export const createTicketValidation = [
  body('title').trim().isLength({ min: 5, max: 200 }).withMessage('Título deve ter entre 5 e 200 caracteres'),
  body('description').trim().isLength({ min: 10 }).withMessage('Descrição deve ter pelo menos 10 caracteres'),
  body('categoryId').isString().isLength({ min: 1, max: 32 }).withMessage('Categoria inválida'),
  body('subcategoryId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Subcategoria inválida'),
  body('priority').isIn(['BAIXA', 'NORMAL', 'ALTA', 'URGENTE']).withMessage('Prioridade inválida'),
  body('departmentId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Departamento inválido'),
];

export const updateTicketValidation = [
  body('title').optional().trim().isLength({ min: 5, max: 200 }).withMessage('Título deve ter entre 5 e 200 caracteres'),
  body('description').optional().trim().isLength({ min: 10 }).withMessage('Descrição deve ter pelo menos 10 caracteres'),
  body('categoryId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Categoria inválida'),
  body('subcategoryId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Subcategoria inválida'),
  body('priority').optional().isIn(['BAIXA', 'NORMAL', 'ALTA', 'URGENTE']).withMessage('Prioridade inválida'),
  body('status').optional().isIn(['ABERTO', 'EM_TRIAGEM', 'EM_ATENDIMENTO', 'AGUARDANDO_USUARIO', 'AGUARDANDO_TERCEIROS', 'RESOLVIDO', 'FECHADO', 'REABERTO']).withMessage('Status inválido'),
  body('assigneeId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Responsável inválido'),
  body('departmentId').optional().isString().isLength({ min: 1, max: 32 }).withMessage('Departamento inválido'),
];

export const addMessageValidation = [
  body('content').trim().isLength({ min: 1 }).withMessage('Mensagem não pode ser vazia'),
  body('type').isIn(['SOLICITANTE', 'SUPORTE', 'INTERNO']).withMessage('Tipo de mensagem inválido'),
];

export async function createTicketController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const ticket = await createTicket(
    { ...req.body, requesterId: req.user.userId },
    req.user.userId
  );

  return res.status(201).json(ticket);
}

export async function listTicketsController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const isBasic = req.user.roles.includes('BASICO');
  const isSuporte = req.user.roles.includes('SUPORTE');

  const filters: any = {
    page: parseInt(req.query.page as string) || 1,
    limit: parseInt(req.query.limit as string) || 20,
    status: req.query.status as string,
    priority: req.query.priority as string,
    categoryId: req.query.categoryId as string,
    departmentId: req.query.departmentId as string,
    search: req.query.search as string,
    sortBy: req.query.sortBy as string || 'createdAt',
    sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc',
  };

  if (req.query.startDate) filters.startDate = new Date(req.query.startDate as string);
  if (req.query.endDate) filters.endDate = new Date(req.query.endDate as string);

  if (isBasic) {
    filters.requesterId = req.user.userId;
  } else if (isSuporte && !req.user.roles.includes('ADMINISTRADOR')) {
    filters.assigneeId = req.query.mine === 'true' ? req.user.userId : undefined;
  }

  const result = await getTickets(filters);
  return res.json(result);
}

export async function getTicketController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const ticket = await getTicketById(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' });

  const isBasic = req.user.roles.includes('BASICO');
  if (isBasic && ticket.requesterId !== req.user.userId) {
    return res.status(403).json({ error: 'Acesso negado' });
  }

  const isSuporte = req.user.roles.includes('SUPORTE');
  if (isSuporte && !req.user.roles.includes('ADMINISTRADOR')) {
    ticket.messages = ticket.messages.filter(m => m.type !== 'INTERNO');
  }

  return res.json(ticket);
}

export async function updateTicketController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const ticket = await getTicketById(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' });

  const isBasic = req.user.roles.includes('BASICO');
  const isSuporte = req.user.roles.includes('SUPORTE');
  const isAdmin = req.user.roles.includes('ADMINISTRADOR');

  if (isBasic) {
    if (ticket.requesterId !== req.user.userId) {
      return res.status(403).json({ error: 'Acesso negado' });
    }
    if (req.body.status || req.body.assigneeId || req.body.priority) {
      return res.status(403).json({ error: 'Permissão insuficiente para alterar este campo' });
    }
  }

  if (isSuporte && !isAdmin) {
    if (ticket.assigneeId && ticket.assigneeId !== req.user.userId) {
      return res.status(403).json({ error: 'Chamado atribuído a outro profissional' });
    }
  }

  const updated = await updateTicket(req.params.id, req.body, req.user.userId);
  return res.json(updated);
}

export async function addMessageController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const ticket = await getTicketById(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' });

  const isBasic = req.user.roles.includes('BASICO');
  const isSuporte = req.user.roles.includes('SUPORTE');

  if (isBasic && ticket.requesterId !== req.user.userId) {
    return res.status(403).json({ error: 'Acesso negado' });
  }

  let messageType = req.body.type;
  if (isBasic) messageType = 'SOLICITANTE';
  else if (isSuporte && !req.user.roles.includes('ADMINISTRADOR') && messageType === 'INTERNO') {
    return res.status(403).json({ error: 'Permissão insuficiente para comentários internos' });
  }

  const message = await addMessage(req.params.id, req.body.content, messageType, req.user.userId);
  return res.status(201).json(message);
}

export async function getDashboardController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const primaryRole = req.user.roles.includes('ADMINISTRADOR') ? 'ADMINISTRADOR' :
                      req.user.roles.includes('SUPORTE') ? 'SUPORTE' : 'BASICO';

  const stats = await getDashboardStats(req.user.userId, primaryRole);
  return res.json(stats);
}

export async function getStatsController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const isBasic = req.user.roles.includes('BASICO');
  const isSuporte = req.user.roles.includes('SUPORTE');

  let userId: string | undefined;
  if (isBasic) userId = req.user.userId;
  else if (isSuporte && !req.user.roles.includes('ADMINISTRADOR') && req.query.mine === 'true') {
    userId = req.user.userId;
  }

  const stats = await getTicketStats(userId, req.user.roles.includes('ADMINISTRADOR') ? 'ADMINISTRADOR' : isSuporte ? 'SUPORTE' : 'BASICO');
  return res.json(stats);
}

export async function assumeTicketController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const isSuporte = req.user.roles.includes('SUPORTE') || req.user.roles.includes('ADMINISTRADOR');
  if (!isSuporte) return res.status(403).json({ error: 'Apenas equipe de suporte pode assumir chamados' });

  const ticket = await getTicketById(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' });

  if (ticket.assigneeId) {
    return res.status(400).json({ error: 'Chamado já possui responsável' });
  }

  const updated = await updateTicket(req.params.id, {
    assigneeId: req.user.userId,
    status: 'EM_ATENDIMENTO',
  }, req.user.userId);

  await createNotification({
    type: 'TICKET_ASSIGNED',
    title: 'Chamado assumido',
    message: `Você assumiu o chamado ${ticket.number}`,
    userId: req.user.userId,
    ticketId: ticket.id,
  });

  return res.json(updated);
}

export async function reopenTicketController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const isSuporte = req.user.roles.includes('SUPORTE') || req.user.roles.includes('ADMINISTRADOR');
  if (!isSuporte) return res.status(403).json({ error: 'Apenas equipe de suporte pode reabrir chamados' });

  const ticket = await getTicketById(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' });

  if (!['FECHADO', 'RESOLVIDO'].includes(ticket.status)) {
    return res.status(400).json({ error: 'Apenas chamados fechados ou resolvidos podem ser reabertos' });
  }

  const updated = await updateTicket(req.params.id, { status: 'REABERTO' }, req.user.userId);
  return res.json(updated);
}