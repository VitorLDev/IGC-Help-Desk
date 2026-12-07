import { Router } from 'express';
import { body } from 'express-validator';
import {
  getSlaDashboardController,
  listSlaPoliciesController,
  updateSlaPolicyController,
} from '../controllers/report.controller';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/async-handler.middleware';

const priorities = ['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'];
const statuses = [
  'ABERTO',
  'EM_TRIAGEM',
  'EM_ATENDIMENTO',
  'AGUARDANDO_USUARIO',
  'AGUARDANDO_TERCEIROS',
  'RESOLVIDO',
  'FECHADO',
  'REABERTO',
];

const policyValidation = [
  body('targets').isArray({ min: 4, max: 4 }).withMessage('Informe metas para as quatro prioridades'),
  body('targets.*.priority').isIn(priorities).withMessage('Prioridade inválida'),
  body('targets.*.responseMinutes').isInt({ min: 1, max: 525600 }).toInt(),
  body('targets.*.resolutionMinutes').isInt({ min: 1, max: 525600 }).toInt(),
  body('targets').custom(targets => Array.isArray(targets)
    && new Set(targets.map((target: { priority: string }) => target.priority)).size === 4)
    .withMessage('Cada prioridade deve aparecer uma única vez'),
  body('pauseStatuses').isArray({ max: 8 }),
  body('pauseStatuses.*').isIn(statuses),
];

const router = Router();

router.use(authMiddleware);
router.get('/dashboard', requirePermission('reports:read'), asyncHandler(getSlaDashboardController));
router.get('/policies', requirePermission('settings:read'), asyncHandler(listSlaPoliciesController));
router.put('/policies/:id', requirePermission('settings:update'), policyValidation, validate, asyncHandler(updateSlaPolicyController));

export default router;
