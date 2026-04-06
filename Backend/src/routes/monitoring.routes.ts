import { Router } from 'express';
import MonitoringController from '../controllers/MonitoringController';

const router: Router = Router();

router.get('/history/:serialNumber', MonitoringController.getHistory);
router.get('/alerts/active', MonitoringController.getActiveAlerts);
router.get('/summary', MonitoringController.getSummary);

export default router;
