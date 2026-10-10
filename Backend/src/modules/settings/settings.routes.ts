import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { SettingsController } from "./settings.controller";

const router: Router = Router();

applyRoute(router, "get", "/", asController(SettingsController), "get");
applyRoute(router, "post", "/", asController(SettingsController), "create");
applyRoute(router, "put", "/", asController(SettingsController), "update");
applyRoute(router, "delete", "/", asController(SettingsController), "remove");

export { router as settingsRoutes };
export default router;
