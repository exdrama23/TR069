import { Router } from 'express';
import MonitoringController from '../controllers/MonitoringController';
import { authMiddleware } from '../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/history/:serialNumber', MonitoringController.getHistory);
router.get('/alerts/active', MonitoringController.getActiveAlerts);
router.get('/summary', MonitoringController.getSummary);
router.get('/integrations', MonitoringController.getIntegrationsHealth);

export default router;
