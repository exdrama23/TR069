import { Router } from 'express';
import { MessageTemplateController } from '../controllers/MessageTemplateController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', MessageTemplateController.list);
router.get('/:id', MessageTemplateController.getById);
router.post('/', MessageTemplateController.create);
router.put('/:id', MessageTemplateController.update);
router.delete('/:id', MessageTemplateController.delete);

export default router;
