import { container } from "../../core/di/container";
import { ServiceController } from "./service.controller";
import { ServiceDefinitionRepository } from "./service-definition.repository";
import { ServiceInstanceRepository } from "./service-instance.repository";
import { serviceRoutes } from "./service.routes";

export { ServiceController, ServiceDefinitionRepository, ServiceInstanceRepository, serviceRoutes };

export function registerServiceModule(): void {
    container.registerSingleton(ServiceDefinitionRepository);
    container.registerSingleton(ServiceInstanceRepository);
}
