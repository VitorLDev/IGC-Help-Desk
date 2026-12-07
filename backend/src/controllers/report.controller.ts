import type { Request, Response } from 'express';
import { getExecutiveMetrics } from '../services/executive.service';
import { getSlaDashboardStats, getSlaPolicies, updateSlaPolicy } from '../services/sla.service';
import { parseDateRange } from '../utils/date-range';

export async function getExecutiveDashboardController(req: Request, res: Response) {
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) return res.status(400).json({ error: 'Período inválido; informe até 366 dias' });
  const metrics = await getExecutiveMetrics(range.from, range.to);
  return res.json({ period: range, ...metrics });
}

export async function getSlaDashboardController(req: Request, res: Response) {
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) return res.status(400).json({ error: 'Período inválido; informe até 366 dias' });
  const metrics = await getSlaDashboardStats(range.from, range.to);
  return res.json({ period: range, ...metrics });
}

export async function listSlaPoliciesController(_req: Request, res: Response) {
  return res.json(await getSlaPolicies());
}

export async function updateSlaPolicyController(req: Request, res: Response) {
  const policy = await updateSlaPolicy(req.params.id, req.body.targets, req.body.pauseStatuses);
  return res.json(policy);
}
