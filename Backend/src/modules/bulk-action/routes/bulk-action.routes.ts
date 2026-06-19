import { Router } from 'express';
import { BulkActionController } from '../bulk-action.controller';
import { authMiddleware } from '../../../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.post('/', BulkActionController.create);
router.get('/', BulkActionController.list);
router.delete('/:id', BulkActionController.delete);

export default router;
