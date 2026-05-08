import { Router } from 'express';
import CpeController from '../controllers/CpeController';

const router: Router = Router();

router.get('/', CpeController.getAll);
router.get('/:id', CpeController.getById);
router.get('/:id/connected-devices', CpeController.getConnectedDevices);
router.get('/:id/ports', CpeController.getPorts);
router.get('/:id/logs', CpeController.getLogs);
router.post('/reboot', CpeController.reboot);
router.post('/wifi', CpeController.updateWifi);
router.post('/wifi/password', CpeController.updateWifiPassword);
router.post('/wifi/channel', CpeController.updateWifiChannel);
router.post('/custom-rpc', CpeController.customRpc);
router.post('/schedule', CpeController.scheduleTask);

export default router;
