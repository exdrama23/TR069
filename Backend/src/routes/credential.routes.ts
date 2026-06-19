import { Router } from 'express';
import { CredentialController } from '../controllers/CredentialController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.post('/', CredentialController.create);
router.get('/', CredentialController.list);
router.get('/:id', CredentialController.getById);
router.put('/:id', CredentialController.update);
router.delete('/:id', CredentialController.delete);

export default router;
