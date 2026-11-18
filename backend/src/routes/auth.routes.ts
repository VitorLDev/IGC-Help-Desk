import { Router } from 'express';
import { login, me, refreshToken, logout, changePassword } from '../controllers/auth.controller';
import { loginValidation, changePasswordValidation } from '../controllers/auth.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.post('/login', loginValidation, validate, login);
router.post('/refresh', refreshToken);
router.post('/logout', logout);
router.get('/me', authMiddleware, me);
router.post('/change-password', authMiddleware, changePasswordValidation, validate, changePassword);

export default router;