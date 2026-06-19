import { Router } from 'express';
import { MapController } from '../map.controller';
import { authMiddleware } from '../../../core/config/auth';

const router: Router = Router();

router.use(authMiddleware);

router.get('/cpes', MapController.getCpeLocations);

export default router;
