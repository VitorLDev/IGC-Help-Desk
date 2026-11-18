import { Router } from 'express';
import {
  createTicketController,
  listTicketsController,
  getTicketController,
  updateTicketController,
  addMessageController,
  getDashboardController,
  getStatsController,
  assumeTicketController,
  reopenTicketController,
} from '../controllers/ticket.controller';
import {
  createTicketValidation,
  updateTicketValidation,
  addMessageValidation,
} from '../controllers/ticket.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware, requirePermission, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/dashboard', getDashboardController);
router.get('/stats', getStatsController);
router.get('/', listTicketsController);
router.post('/', createTicketValidation, validate, createTicketController);
router.get('/:id', getTicketController);
router.patch('/:id', updateTicketValidation, validate, updateTicketController);
router.post('/:id/messages', addMessageValidation, validate, addMessageController);
router.post('/:id/assume', requirePermission('tickets:assign'), assumeTicketController);
router.post('/:id/reopen', requirePermission('tickets:change-status'), reopenTicketController);

export default router;