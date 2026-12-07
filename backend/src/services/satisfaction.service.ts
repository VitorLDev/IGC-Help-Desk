import { AppError } from '../middleware/error.middleware';
import prisma from '../config/prisma';

export async function submitTicketSatisfaction(input: {
  ticketId: string;
  requesterId: string;
  rating: number;
  nps: number;
  comment?: string;
}) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: input.ticketId },
    select: { id: true, requesterId: true, assigneeId: true, status: true },
  });
  if (!ticket) throw new AppError(404, 'Chamado não encontrado');
  if (ticket.requesterId !== input.requesterId) throw new AppError(403, 'Apenas o solicitante pode avaliar este chamado');
  if (!['RESOLVIDO', 'FECHADO'].includes(ticket.status)) {
    throw new AppError(400, 'A avaliação fica disponível após a resolução do chamado');
  }

  return prisma.ticketSatisfaction.create({
    data: {
      ticketId: ticket.id,
      requesterId: ticket.requesterId,
      technicianId: ticket.assigneeId,
      rating: input.rating,
      nps: input.nps,
      comment: input.comment?.trim() || null,
    },
  });
}
