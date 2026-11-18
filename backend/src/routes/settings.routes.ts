import { Router } from 'express';
import {
  getSettingsController,
  getSettingController,
  updateSettingController,
  deleteSettingController,
  initializeDefaultsController,
} from '../controllers/settings.controller';
import { updateSettingValidation } from '../controllers/settings.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', requirePermission('settings:read'), getSettingsController);
router.post('/initialize', requirePermission('settings:update'), initializeDefaultsController);
router.get('/:key', requirePermission('settings:read'), getSettingController);
router.patch('/:key', requirePermission('settings:update'), updateSettingValidation, validate, updateSettingController);
router.delete('/:key', requirePermission('settings:update'), deleteSettingController);

export default router;