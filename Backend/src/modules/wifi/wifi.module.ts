import { container } from "../../core/di/container";
import { WifiConfigService as WifiService } from "./services/wifi-config.service";
import { wifiRoutes } from "./wifi.routes";
import { WifiGenieAdapter } from "./adapters/wifi-genie.adapter";
import { WifiConfigService } from "./services/wifi-config.service";
import { Tr181Strategy, Tr098Strategy } from "./strategies/wifi.strategy";
import { WifiStrategyFactory } from "./strategies/wifi-strategy.factory";
import { GenieTaskFactory } from "../../integrations/genieacs/genie-task.factory";

export { WifiService, wifiRoutes };

export function registerWifiModule(): void {
    container.registerSingleton(WifiGenieAdapter);
    container.registerSingleton(Tr181Strategy);
    container.registerSingleton(Tr098Strategy);
    container.registerSingleton(WifiStrategyFactory);
    container.registerSingleton(GenieTaskFactory);
    container.registerSingleton(WifiConfigService);
}
