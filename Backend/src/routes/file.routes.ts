import { Router } from 'express';
import { FileController } from '../controllers/FileController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.post('/', FileController.create);
router.get('/', FileController.list);
router.delete('/:id', FileController.delete);

export default router;
