import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { MonitoringController } from "./monitoring.controller";

const router: Router = Router();

applyRoute(router, "get", "/history/:serialNumber", asController(MonitoringController), "getHistory");
applyRoute(router, "get", "/alerts/active", asController(MonitoringController), "getActiveAlerts");
applyRoute(router, "get", "/summary", asController(MonitoringController), "getSummary");
applyRoute(router, "get", "/integrations", asController(MonitoringController), "getIntegrationsHealth");

export { router as monitoringRoutes };
export default router;
