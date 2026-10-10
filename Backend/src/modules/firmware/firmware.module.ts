import { container } from "../../core/di/container";
import { FirmwareController } from "./firmware.controller";
import { FirmwareService } from "./firmware.service";
import { FirmwareRepository } from "./firmware.repository";
import { firmwareRoutes } from "./firmware.routes";
export { FirmwareController, FirmwareService, FirmwareRepository, firmwareRoutes };
export function registerFirmwareModule(): void {
    container.registerSingleton(FirmwareRepository);
}
