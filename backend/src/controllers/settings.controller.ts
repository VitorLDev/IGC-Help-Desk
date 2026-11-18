import { Request, Response } from 'express';
import { body } from 'express-validator';
import { getSettings, getSetting, setSetting, deleteSetting, DEFAULT_SETTINGS } from '../services/settings.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export async function getSettingsController(req: AuthenticatedRequest, res: Response) {
  const settings = await getSettings();
  return res.json({ ...DEFAULT_SETTINGS, ...settings });
}

export async function getSettingController(req: AuthenticatedRequest, res: Response) {
  const value = await getSetting(req.params.key);
  if (value === null) return res.status(404).json({ error: 'Configuração não encontrada' });
  return res.json({ key: req.params.key, value });
}

export const updateSettingValidation = [
  body('value').exists().withMessage('Valor é obrigatório'),
];

export async function updateSettingController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  const setting = await setSetting(req.params.key, req.body.value, req.user.userId);
  return res.json(setting);
}

export async function deleteSettingController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  await deleteSetting(req.params.key, req.user.userId);
  return res.json({ message: 'Configuração removida' });
}

export async function initializeDefaultsController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Não autenticado' });

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await setSetting(key, value, req.user.userId);
  }

  return res.json({ message: 'Configurações padrão inicializadas' });
}