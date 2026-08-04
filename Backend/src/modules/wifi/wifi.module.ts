import { wifiService as WifiService } from './wifi.service';
import { wifiRoutes } from './wifi.routes';

export { WifiService, wifiRoutes };

export function registerWifiModule(): void {
  // sem dependencias DI proprias
}
