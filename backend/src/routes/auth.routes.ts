import { Router } from 'express';
import {
  login,
  me,
  refreshToken,
  logout,
  changePassword,
  getEntraStatus,
  startEntraLogin,
  completeEntraLogin,
  exchangeEntraSession,
} from '../controllers/auth.controller';
import { loginValidation, changePasswordValidation } from '../controllers/auth.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.post('/login', loginValidation, validate, login);
router.post('/refresh', refreshToken);
router.post('/logout', logout);
router.get('/me', authMiddleware, me);
router.post('/change-password', authMiddleware, changePasswordValidation, validate, changePassword);
router.get('/entra/status', getEntraStatus);
router.get('/entra/start', startEntraLogin);
router.get('/entra/callback', completeEntraLogin);
router.post('/entra/session', exchangeEntraSession);

export default router;