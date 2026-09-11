import { container } from '../../core/di/container';
import { CpeController } from './cpe.controller';
import { DeviceService } from './cpe.service';
import { CpeDeviceService } from './cpe-device.service';
import { CpeRepository } from './cpe.repository';
import { cpeRoutes } from './cpe.routes';
import { CpeGenieAdapter } from './adapters/cpe-genie.adapter';
import { CpeQueryService } from './services/cpe-query.service';
import { CpeCommandService } from './services/cpe-command.service';
import { RpcService } from './services/rpc.service';
import { RpcController } from './rpc.controller';
import { RedisService } from '../../infra/redis/redis.service';
import { CpeCache } from '../../infra/cache/cpe-cache';
import { GenieNbiAdapter } from '../../integrations/genieacs/genie-nbi.adapter';

export { CpeController, DeviceService as CpeService, CpeDeviceService, CpeRepository, cpeRoutes, RpcService, RpcController };

export function registerCpeModule(): void {
  container.registerSingleton(RedisService);
  container.registerSingleton(CpeCache);
  container.registerSingleton(GenieNbiAdapter);
  container.registerSingleton(CpeRepository);
  container.registerSingleton(CpeGenieAdapter);
  container.registerSingleton(CpeQueryService);
  container.registerSingleton(CpeCommandService);
  container.registerSingleton(RpcService);
}
