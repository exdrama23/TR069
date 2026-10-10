import { MonitoringController } from "./monitoring.controller";
import MonitoringService from "./monitoring.service";
import { monitoringRoutes } from "./monitoring.routes";

export { MonitoringController, MonitoringService, monitoringRoutes };

export function registerMonitoringModule(): void {
    // sem dependencias DI proprias
}
