import { Router } from 'express';
import { BulkActionController } from '../controllers/BulkActionController';

const router = Router();

router.post('/', BulkActionController.create);
router.get('/', BulkActionController.list);

export default router;
