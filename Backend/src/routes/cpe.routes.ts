import { Router } from 'express';
import CpeController from '../controllers/CpeController';

const router: Router = Router();

router.get('/', CpeController.getAll);
router.get('/:id', CpeController.getById);
router.post('/reboot', CpeController.reboot);

export default router;
