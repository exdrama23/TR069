import { Router } from 'express';
import { SettingsController } from '../controllers/SettingsController';
import { authMiddleware } from '../config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', SettingsController.get);
router.put('/', SettingsController.update);

export default router;
