import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { TemplateController } from "./template.controller";

const router: Router = Router();

applyRoute(router, "get", "/", asController(TemplateController), "list");
applyRoute(router, "post", "/", asController(TemplateController), "create");
applyRoute(router, "put", "/:id", asController(TemplateController), "update");
applyRoute(router, "delete", "/:id", asController(TemplateController), "delete");
applyRoute(router, "post", "/apply", asController(TemplateController), "applyBulk");

export { router as templateRoutes };
export default router;
