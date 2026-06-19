import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../core/config/env';
import WebhookController from '../controllers/WebhookController';

const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições ao webhook.' },
});

const router: Router = Router();

const validateIxcWebhook = (req: any, res: any, next: any) => {
  const secret = req.headers['x-ixc-webhook-secret'] || req.headers['authorization'];
  if (env.IXC_WEBHOOK_SECRET && secret !== env.IXC_WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'Assinatura inválida' });
  }
  next();
};

router.post('/ixc', webhookLimiter, validateIxcWebhook, WebhookController.ixcWebhook);

export default router;
