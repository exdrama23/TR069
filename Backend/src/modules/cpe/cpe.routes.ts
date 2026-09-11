import { Router } from 'express';
import { applyRoute } from '../../core/middleware/applyRoute';
import { asController } from '../../core/middleware/types';
import CpeController from './cpe.controller';
import { DiagnosticService } from './diagnostic.service';
import { DiscoveryService } from './discovery.service';
import { LocationService } from './location.service';
import { RpcController } from './rpc.controller';

const router: Router = Router();

// CRUD
applyRoute(router, 'get', '/', asController(CpeController), 'getAll');
applyRoute(router, 'post', '/', asController(CpeController), 'create');
applyRoute(router, 'put', '/:id', asController(CpeController), 'update');
applyRoute(router, 'delete', '/:id', asController(CpeController), 'deleteCpe');

// Ações
applyRoute(router, 'post', '/:id/reboot', asController(CpeController), 'reboot');
applyRoute(router, 'post', '/:id/sync', asController(CpeController), 'sync');

// Consulta
applyRoute(router, 'get', '/:id', asController(CpeController), 'getById');
applyRoute(router, 'get', '/:id/health', asController(CpeController), 'getHealth');
applyRoute(router, 'get', '/:id/logs', asController(CpeController), 'getLogs');
applyRoute(router, 'post', '/schedule', asController(CpeController), 'scheduleTask');

// Descoberta de rede
applyRoute(router, 'get', '/:id/connected-devices', asController(DiscoveryService), 'getConnectedHosts');
applyRoute(router, 'get', '/:id/ports', asController(DiscoveryService), 'getDevicePorts');
applyRoute(router, 'get', '/:id/discovery', asController(DiscoveryService), 'getNetworkDevices');

// Localização
applyRoute(router, 'get', '/:id/location', asController(LocationService), 'getDeviceLocation');

// Diagnósticos
applyRoute(router, 'post', '/:id/diagnostics/ping', asController(DiagnosticService), 'runPing');
applyRoute(router, 'post', '/:id/diagnostics/traceroute', asController(DiagnosticService), 'runTraceroute');
applyRoute(router, 'get', '/:id/diagnostics/:type', asController(DiagnosticService), 'getResults');

// Custom RPC — Fase 3: Controller puro (Request/Response) → Service puro (regra)
applyRoute(router, 'post', '/custom-rpc', asController(RpcController), 'execute');
applyRoute(router, 'get', '/:id/rpc-parameters', asController(RpcController), 'getWritableParameters');

export { router as cpeRoutes };
export default router;
