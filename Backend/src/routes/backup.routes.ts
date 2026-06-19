import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { BackupController } from '../controllers/BackupController';
import { authMiddleware } from '../core/config/auth';

const backupLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas operações de backup. Limite: 5/minuto.' },
});

const router: Router = Router();

router.use(authMiddleware);

router.get('/device/:deviceId', BackupController.list);
router.post('/request', backupLimiter, BackupController.request);
router.post('/mass-backup', backupLimiter, BackupController.massBackup);
router.get('/download-url/:id', BackupController.getDownloadUrl);
router.post('/restore/:id', backupLimiter, BackupController.restore);

export default router;
