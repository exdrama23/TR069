import { Router } from 'express';
import { CredentialController } from '../controllers/CredentialController';
import { authMiddleware } from '../config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.post('/', CredentialController.create);
router.get('/', CredentialController.list);
router.delete('/:id', CredentialController.delete);

export default router;
