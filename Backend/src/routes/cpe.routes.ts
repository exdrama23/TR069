import { Router } from 'express';
import CpeController from '../controllers/CpeController';
import { authMiddleware } from '../config/auth';

const router: Router = Router();

router.use(authMiddleware);

// 1. Rotas de Listagem e Criação
router.get('/', CpeController.getAll);
router.post('/', CpeController.create);

// 2. Rotas de Ação (Ações com IDs devem vir antes das consultas genéricas se houver conflito, mas aqui são específicas)
router.post('/:id/reboot', CpeController.reboot);
router.post('/:id/sync', CpeController.sync);
router.post('/:id/wifi', CpeController.updateWifi);
router.post('/:id/wifi/password', CpeController.updateWifiPassword);
router.post('/:id/wifi/channel', CpeController.updateWifiChannel);

// 3. Rotas de Consulta e Diagnóstico
router.get('/:id', CpeController.getById);
router.get('/:id/health', CpeController.getHealth);
router.get('/:id/connected-devices', CpeController.getConnectedDevices);
router.get('/:id/ports', CpeController.getPorts);
router.get('/:id/logs', CpeController.getLogs);
router.post('/:id/diagnostics/ping', CpeController.runPingDiagnostic);
router.post('/:id/diagnostics/traceroute', CpeController.runTracerouteDiagnostic);
router.get('/:id/diagnostics/:type', CpeController.getDiagnosticResults);

// 4. Custom RPC e Outros
router.post('/custom-rpc', CpeController.customRpc);
router.post('/schedule', CpeController.scheduleTask);

// REMOVIDO: router.post('/reboot', ...) e router.post('/sync', ...) que causavam conflito

export default router;
