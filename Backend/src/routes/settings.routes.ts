import { Router } from 'express';
import { SettingsController } from '../controllers/SettingsController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', SettingsController.get);
router.post('/', SettingsController.create);
router.put('/', SettingsController.update);
router.delete('/', SettingsController.remove);

export default router;
