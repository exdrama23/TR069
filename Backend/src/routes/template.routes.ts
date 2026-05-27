import { Router } from 'express';
import { TemplateController } from '../controllers/TemplateController';
import { authMiddleware } from '../config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.post('/', TemplateController.create);
router.get('/', TemplateController.list);
router.put('/:id', TemplateController.update);
router.delete('/:id', TemplateController.delete);

export default router;
