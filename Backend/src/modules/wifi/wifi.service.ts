import "reflect-metadata";
import { container } from "../../core/di/container";
import { WifiConfigService } from "./services/wifi-config.service";

/** @deprecated Use WifiConfigService diretamente via container. Compat mantida para testes. */
export const wifiService = container.resolve(WifiConfigService);
export { WifiConfigService as WifiService };
export default wifiService;
