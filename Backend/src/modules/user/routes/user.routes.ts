import { Router } from 'express';
import { UserController } from '../user.controller';
import { authMiddleware } from '../../../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', UserController.list);
router.post('/', UserController.create);
router.put('/:id', UserController.update);
router.delete('/:id', UserController.remove);
router.get('/levels', UserController.listAccessLevels);

export default router;
