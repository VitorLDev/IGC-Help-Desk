import { body, param } from 'express-validator';
import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { submitTicketSatisfaction } from '../services/satisfaction.service';

export const satisfactionValidation = [
  param('id').isString().isLength({ min: 1, max: 32 }).withMessage('Chamado inválido'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('A nota deve estar entre 1 e 5'),
  body('nps').isInt({ min: 0, max: 10 }).withMessage('O NPS deve estar entre 0 e 10'),
  body('comment').optional({ values: 'null' }).isString().isLength({ max: 2000 })
    .withMessage('O comentário deve ter no máximo 2000 caracteres'),
];

export async function submitTicketSatisfactionController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });
  const satisfaction = await submitTicketSatisfaction({
    ticketId: req.params.id,
    requesterId: req.user.userId,
    rating: Number(req.body.rating),
    nps: Number(req.body.nps),
    comment: req.body.comment,
  });
  return res.status(201).json(satisfaction);
}
