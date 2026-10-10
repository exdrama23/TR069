import { container } from "../../core/di/container";
import { ProvisioningController } from "./provisioning.controller";
import { ProvisioningService } from "./provisioning.service";
import { ProvisioningRepository } from "./provisioning.repository";
import { provisioningRoutes } from "./provisioning.routes";
export { ProvisioningController, ProvisioningService, ProvisioningRepository, provisioningRoutes };
export function registerProvisioningModule(): void {
    container.registerSingleton(ProvisioningRepository);
}
