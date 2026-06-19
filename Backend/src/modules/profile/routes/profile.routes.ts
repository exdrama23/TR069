import { Router } from 'express';
import { ProfileController } from '../profile.controller';
import { authMiddleware } from '../../../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.post('/', ProfileController.create);
router.get('/', ProfileController.list);
router.delete('/:id', ProfileController.delete);

export default router;
