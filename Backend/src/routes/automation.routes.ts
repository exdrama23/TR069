import { Router } from 'express';
import { ProvisioningController } from '../controllers/ProvisioningController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

// Endpoint público para o Hook do GenieACS (protegido por IP na infra)
router.post('/hook', ProvisioningController.handleAcsHook);

router.use(authMiddleware);

router.get('/', ProvisioningController.list);
router.post('/', ProvisioningController.create);
router.patch('/:id/toggle', ProvisioningController.toggle);

export default router;
