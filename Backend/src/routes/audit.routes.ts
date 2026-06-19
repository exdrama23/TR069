import { Router } from 'express';
import AuditController from '../controllers/AuditController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', AuditController.getAll);
router.get('/device/:deviceId', AuditController.getByDevice);

export default router;
