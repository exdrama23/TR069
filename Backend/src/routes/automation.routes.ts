import { Router } from 'express';
import { AutomationController } from '../controllers/AutomationController';
import { authMiddleware } from '../config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.post('/', AutomationController.create);
router.get('/', AutomationController.list);
router.patch('/:id/toggle', AutomationController.toggle);
router.delete('/:id', AutomationController.delete);

export default router;
