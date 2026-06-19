import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { FirmwareController } from '../controllers/FirmwareController';
import { authMiddleware } from '../core/config/auth';
import multer from 'multer';

const firmwareLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas operações de firmware. Limite: 3/5min.' },
});

const router: Router = Router();

// Configuração básica do Multer para simulação de upload local
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/firmwares/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

router.use(authMiddleware);

router.get('/', FirmwareController.list);
router.post('/upload', firmwareLimiter, upload.single('file'), FirmwareController.uploadMetadata);
router.post('/bulk-update', firmwareLimiter, FirmwareController.bulkUpdate);

export default router;
