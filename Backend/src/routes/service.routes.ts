import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { ServiceController } from '../controllers/ServiceController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

const validateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Limite de validações excedido. Aguarde 1 minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const executeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Limite de execuções excedido. Aguarde 1 minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Definitions
router.get('/definitions', ServiceController.listDefinitions);
router.get('/definitions/:id', ServiceController.getDefinition);
router.post('/definitions', ServiceController.createDefinition);
router.put('/definitions/:id', ServiceController.updateDefinition);
router.delete('/definitions/:id', ServiceController.deleteDefinition);

// Instances
router.get('/instances', ServiceController.listInstances);
router.get('/instances/:id', ServiceController.getInstance);
router.post('/instances', ServiceController.createInstance);
router.post('/instances/:id/retry', executeLimiter, ServiceController.retryInstance);

// Script utilities
router.post('/validate-script', validateLimiter, ServiceController.validateScript);
router.post('/test-script', executeLimiter, ServiceController.testScript);

export default router;
