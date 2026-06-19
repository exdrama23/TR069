import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import CpeController from '../controllers/CpeController';
import { DiagnosticService } from '../services/DiagnosticService';
import { DiscoveryService } from '../services/DiscoveryService';
import { LocationService } from '../services/LocationService';
import { RpcService } from '../services/RpcService';
import { authMiddleware } from '../core/config/auth';

const actionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas ações neste dispositivo. Limite: 10/minuto.' },
});

const diagnosticLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitos diagnósticos. Limite: 20/5min.' },
});

const router: Router = Router();
router.use(authMiddleware);

// CRUD
router.get('/', CpeController.getAll);
router.post('/', CpeController.create);
router.put('/:id', CpeController.update);
router.delete('/:id', CpeController.deleteCpe);

// Ações
router.post('/:id/reboot', actionLimiter, CpeController.reboot);
router.post('/:id/sync', actionLimiter, CpeController.sync);

// Consulta
router.get('/:id', CpeController.getById);
router.get('/:id/health', CpeController.getHealth);
router.get('/:id/logs', CpeController.getLogs);

// Descoberta de rede
router.get('/:id/connected-devices', DiscoveryService.getConnectedHosts);
router.get('/:id/ports', DiscoveryService.getDevicePorts);
router.get('/:id/discovery', DiscoveryService.getNetworkDevices);

// Localização
router.get('/:id/location', LocationService.getDeviceLocation);

// Diagnósticos
router.post('/:id/diagnostics/ping', diagnosticLimiter, DiagnosticService.runPing);
router.post('/:id/diagnostics/traceroute', diagnosticLimiter, DiagnosticService.runTraceroute);
router.get('/:id/diagnostics/:type', DiagnosticService.getResults);

// Custom RPC
router.post('/custom-rpc', actionLimiter, RpcService.execute);
router.get('/:id/rpc-parameters', RpcService.getWritableParameters);
router.post('/schedule', actionLimiter, CpeController.scheduleTask);

export default router;
