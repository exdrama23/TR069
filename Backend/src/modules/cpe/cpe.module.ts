import { container } from '../../core/di/container';
import { CpeController } from './cpe.controller';
import { DeviceService } from './cpe.service';
import { CpeDeviceService } from './cpe-device.service';
import { CpeRepository } from './cpe.repository';
import { cpeRoutes } from './cpe.routes';
export { CpeController, DeviceService as CpeService, CpeDeviceService, CpeRepository, cpeRoutes };
export function registerCpeModule(): void {
  container.registerSingleton(CpeRepository);
}
