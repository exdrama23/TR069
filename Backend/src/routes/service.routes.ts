import { Router } from 'express';
import { ServiceController } from '../controllers/ServiceController';
import { authMiddleware } from '../config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/definitions', ServiceController.listDefinitions);
router.post('/definitions', ServiceController.createDefinition);

export default router;
