import { Router, type Express } from 'express';
import { BulkActionController } from '../controllers/BulkActionController';

const router: Router = Router();

router.post('/', BulkActionController.create);
router.get('/', BulkActionController.list);

export default router;
