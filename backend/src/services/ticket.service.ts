import prisma from '../config/prisma';
import { createAuditLog } from './audit.service';
import { createNotification, createNotificationsForUsers, NotificationType } from './notification.service';

export interface CreateTicketData {
  title: string;
  description: string;
  categoryId: string;
  subcategoryId?: string;
  priority: 'BAIXA' | 'NORMAL' | 'ALTA' | 'URGENTE';
  departmentId?: string;
  requesterId: string;
}

export interface UpdateTicketData {
  title?: string;
  description?: string;
  categoryId?: string;
  subcategoryId?: string;
  priority?: 'BAIXA' | 'NORMAL' | 'ALTA' | 'URGENTE';
  status?: 'ABERTO' | 'EM_TRIAGEM' | 'EM_ATENDIMENTO' | 'AGUARDANDO_USUARIO' | 'AGUARDANDO_TERCEIROS' | 'RESOLVIDO' | 'FECHADO' | 'REABERTO';
  assigneeId?: string | null;
  departmentId?: string | null;
}

export async function generateTicketNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.ticket.count({
    where: {
      createdAt: {
        gte: new Date(`${year}-01-01`),
        lt: new Date(`${year + 1}-01-01`),
      },
    },
  });
  return `TK-${year}-${String(count + 1).padStart(5, '0')}`;
}

export async function createTicket(data: CreateTicketData, userId: string) {
  const number = await generateTicketNumber();

  const ticket = await prisma.ticket.create({
    data: {
      number,
      title: data.title,
      description: data.description,
      categoryId: data.categoryId,
      subcategoryId: data.subcategoryId,
      priority: data.priority,
      departmentId: data.departmentId,
      requesterId: data.requesterId,
      status: 'ABERTO',
    },
    include: {
      category: true,
      subcategory: true,
      requester: { select: { id: true, name: true, email: true } },
      department: true,
    },
  });

  await createAuditLog({
    action: 'CREATE',
    entity: 'Ticket',
    entityId: ticket.id,
    newData: { number: ticket.number, title: ticket.title, status: ticket.status },
    userId,
  });

  await createNotification({
    type: 'TICKET_CREATED',
    title: 'Novo chamado criado',
    message: `Chamado ${ticket.number} - ${ticket.title} foi aberto`,
    userId: data.requesterId,
    ticketId: ticket.id,
  });

  return ticket;
}

export async function getTickets(filters: {
  requesterId?: string;
  assigneeId?: string;
  status?: string;
  priority?: string;
  categoryId?: string;
  departmentId?: string;
  search?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) {
  const {
    requesterId,
    assigneeId,
    status,
    priority,
    categoryId,
    departmentId,
    search,
    startDate,
    endDate,
    page = 1,
    limit = 20,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = filters;

  const where: any = {};

  if (requesterId) where.requesterId = requesterId;
  if (assigneeId) where.assigneeId = assigneeId;
  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (categoryId) where.categoryId = categoryId;
  if (departmentId) where.departmentId = departmentId;
  if (search) {
    where.OR = [
      { number: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = startDate;
    if (endDate) where.createdAt.lte = endDate;
  }

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      include: {
        category: true,
        subcategory: true,
        requester: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        department: true,
        _count: { select: { messages: true, attachments: true } },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.ticket.count({ where }),
  ]);

  return {
    tickets,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getTicketById(id: string) {
  return prisma.ticket.findUnique({
    where: { id },
    include: {
      category: true,
      subcategory: true,
      requester: { select: { id: true, name: true, email: true, avatarUrl: true } },
      assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
      department: true,
      messages: {
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      attachments: {
        include: {
          user: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      history: {
        include: {
          user: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      assignments: {
        include: {
          assignee: { select: { id: true, name: true } },
          assignedBy: { select: { id: true, name: true } },
        },
        orderBy: { assignedAt: 'desc' },
      },
    },
  });
}

export async function updateTicket(id: string, data: UpdateTicketData, userId: string) {
  const currentTicket = await prisma.ticket.findUnique({
    where: { id },
    include: { requester: true, assignee: true },
  });

  if (!currentTicket) return null;

  const oldData: Record<string, any> = {};
  const newData: Record<string, any> = {};

  Object.keys(data).forEach((key) => {
    const typedKey = key as keyof UpdateTicketData;
    if (data[typedKey] !== undefined && currentTicket[typedKey as keyof typeof currentTicket] !== data[typedKey]) {
      oldData[key] = currentTicket[typedKey as keyof typeof currentTicket];
      newData[key] = data[typedKey];
    }
  });

  const updateData: any = { ...data };

  if (data.status === 'RESOLVIDO' && currentTicket.status !== 'RESOLVIDO') {
    updateData.resolvedAt = new Date();
  }
  if (data.status === 'FECHADO' && currentTicket.status !== 'FECHADO') {
    updateData.closedAt = new Date();
  }

  const ticket = await prisma.ticket.update({
    where: { id },
    data: updateData,
    include: {
      category: true,
      subcategory: true,
      requester: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      department: true,
    },
  });

  if (Object.keys(oldData).length > 0) {
    await createAuditLog({
      action: 'UPDATE',
      entity: 'Ticket',
      entityId: id,
      oldData,
      newData,
      userId,
    });

    if (data.status && data.status !== currentTicket.status) {
      await createNotification({
        type: 'TICKET_STATUS_CHANGED',
        title: 'Status do chamado alterado',
        message: `Chamado ${ticket.number} mudou de ${currentTicket.status} para ${data.status}`,
        userId: ticket.requesterId,
        ticketId: ticket.id,
      });

      if (ticket.assigneeId && ticket.assigneeId !== userId) {
        await createNotification({
          type: 'TICKET_STATUS_CHANGED',
          title: 'Status do chamado alterado',
          message: `Chamado ${ticket.number} mudou de ${currentTicket.status} para ${data.status}`,
          userId: ticket.assigneeId,
          ticketId: ticket.id,
        });
      }
    }

    if (data.assigneeId !== undefined && data.assigneeId !== currentTicket.assigneeId) {
      if (data.assigneeId) {
        await createNotification({
          type: 'TICKET_ASSIGNED',
          title: 'Chamado atribuído a você',
          message: `Você foi designado para atender o chamado ${ticket.number}`,
          userId: data.assigneeId,
          ticketId: ticket.id,
        });
      }

      await prisma.ticketAssignment.create({
        data: {
          ticketId: id,
          assigneeId: data.assigneeId!,
          assignedById: userId,
        },
      });
    }
  }

  return ticket;
}

export async function addMessage(ticketId: string, content: string, type: 'SOLICITANTE' | 'SUPORTE' | 'INTERNO', userId: string) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { requester: true, assignee: true },
  });

  if (!ticket) return null;

  const message = await prisma.ticketMessage.create({
    data: { content, type, ticketId, userId },
    include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
  });

  await createAuditLog({
    action: 'CREATE',
    entity: 'TicketMessage',
    entityId: message.id,
    newData: { content: content.substring(0, 100), type },
    userId,
  });

  const notifyUserIds: string[] = [];
  if (type === 'SUPORTE' || type === 'INTERNO') {
    if (ticket.requesterId !== userId) notifyUserIds.push(ticket.requesterId);
  } else {
    if (ticket.assigneeId && ticket.assigneeId !== userId) notifyUserIds.push(ticket.assigneeId);
  }

  if (notifyUserIds.length > 0) {
    await createNotificationsForUsers(notifyUserIds, {
      type: 'TICKET_MESSAGE_ADDED',
      title: 'Nova mensagem no chamado',
      message: `${message.user.name} respondeu no chamado ${ticket.number}`,
      ticketId: ticket.id,
    });
  }

  return message;
}

export async function getTicketStats(userId?: string, role?: string) {
  const where: any = {};

  if (role === 'BASICO' && userId) {
    where.requesterId = userId;
  } else if (role === 'SUPORTE' && userId) {
    where.OR = [{ assigneeId: userId }, { assigneeId: null }];
  }

  const [total, byStatus, byPriority, byCategory, recent] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.groupBy({ by: ['status'], where, _count: true }),
    prisma.ticket.groupBy({ by: ['priority'], where, _count: true }),
    prisma.ticket.groupBy({ by: ['categoryId'], where, _count: true }),
    prisma.ticket.findMany({
      where,
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { category: true, requester: { select: { name: true } } },
    }),
  ]);

  const categories = await prisma.ticketCategory.findMany({
    where: { id: { in: byCategory.map(c => c.categoryId) } },
  });

  return {
    total,
    byStatus: byStatus.map(s => ({ status: s.status, count: s._count })),
    byPriority: byPriority.map(p => ({ priority: p.priority, count: p._count })),
    byCategory: byCategory.map(c => ({
      category: categories.find(cat => cat.id === c.categoryId)?.name || c.categoryId,
      count: c._count,
    })),
    recent,
  };
}

export async function getDashboardStats(userId: string, role: string) {
  const baseWhere = role === 'BASICO' ? { requesterId: userId } : 
                    role === 'SUPORTE' ? { OR: [{ assigneeId: userId }, { assigneeId: null }] } : {};

  const [total, abertos, andamento, aguardandoUsuario, resolvidos, fechados, altaPrioridade, meusChamados] = await Promise.all([
    prisma.ticket.count({ where: baseWhere }),
    prisma.ticket.count({ where: { ...baseWhere, status: 'ABERTO' } }),
    prisma.ticket.count({ where: { ...baseWhere, status: 'EM_ATENDIMENTO' } }),
    prisma.ticket.count({ where: { ...baseWhere, status: 'AGUARDANDO_USUARIO' } }),
    prisma.ticket.count({ where: { ...baseWhere, status: 'RESOLVIDO' } }),
    prisma.ticket.count({ where: { ...baseWhere, status: 'FECHADO' } }),
    prisma.ticket.count({ where: { ...baseWhere, priority: { in: ['ALTA', 'URGENTE'] } } }),
    prisma.ticket.count({ where: { assigneeId: userId } }),
  ]);

  const ticketsPorMes = await prisma.$queryRaw<{ mes: string; total: number | bigint }[]>`
    SELECT strftime('%Y-%m', "createdAt") as mes, COUNT(*) as total
    FROM "tickets"
    WHERE "createdAt" >= date('now', '-6 months')
    GROUP BY mes
    ORDER BY mes
  `;

  const ticketsPorCategoria = await prisma.ticket.groupBy({
    by: ['categoryId'],
    where: baseWhere,
    _count: true,
  });

  const categorias = await prisma.ticketCategory.findMany({
    where: { id: { in: ticketsPorCategoria.map(c => c.categoryId) } },
  });

  return {
    total,
    abertos,
    andamento,
    aguardandoUsuario,
    resolvidos,
    fechados,
    altaPrioridade,
    meusChamados,
    ticketsPorMes: ticketsPorMes.map(ticket => ({ ...ticket, total: Number(ticket.total) })),
    ticketsPorCategoria: ticketsPorCategoria.map(c => ({
      categoria: categorias.find(cat => cat.id === c.categoryId)?.name || c.categoryId,
      count: c._count,
    })),
  };
}