import { Router } from 'express';
import { TemplateController } from '../controllers/TemplateController';

const router: Router = Router();

router.post('/', TemplateController.create);
router.get('/', TemplateController.list);
router.delete('/:id', TemplateController.delete);

export default router;
