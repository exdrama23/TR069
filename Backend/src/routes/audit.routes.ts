import { Router } from 'express';
import AuditController from '../controllers/AuditController';

const router: Router = Router();

router.get('/', AuditController.getAll);
router.get('/device/:deviceId', AuditController.getByDevice);

export default router;
