import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { ServiceController } from "./service.controller";

const router: Router = Router();

applyRoute(router, "get", "/definitions", asController(ServiceController), "listDefinitions");
applyRoute(router, "get", "/definitions/:id", asController(ServiceController), "getDefinition");
applyRoute(router, "post", "/definitions", asController(ServiceController), "createDefinition");
applyRoute(router, "put", "/definitions/:id", asController(ServiceController), "updateDefinition");
applyRoute(router, "delete", "/definitions/:id", asController(ServiceController), "deleteDefinition");

applyRoute(router, "get", "/instances", asController(ServiceController), "listInstances");
applyRoute(router, "get", "/instances/:id", asController(ServiceController), "getInstance");
applyRoute(router, "post", "/instances", asController(ServiceController), "createInstance");
applyRoute(router, "post", "/instances/:id/retry", asController(ServiceController), "retryInstance");

applyRoute(router, "post", "/validate-script", asController(ServiceController), "validateScript");
applyRoute(router, "post", "/test-script", asController(ServiceController), "testScript");

export { router as serviceRoutes };
export default router;
