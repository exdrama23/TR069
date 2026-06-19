import { Router } from 'express';
import { TemplateController } from '../controllers/TemplateController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', TemplateController.list);
router.post('/', TemplateController.create);
router.put('/:id', TemplateController.update);
router.delete('/:id', TemplateController.delete);
router.post('/apply', TemplateController.applyBulk);

export default router;
