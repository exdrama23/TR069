import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { authMiddleware } from '../core/config/auth';
import rateLimit from 'express-rate-limit';

const router: Router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // 5 tentativas
  message: { error: 'Muitas tentativas de login. Tente novamente em 15 minutos.' }
});

router.post('/login', loginLimiter, AuthController.login);
router.get('/me', authMiddleware, AuthController.me);

export default router;
