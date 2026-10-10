import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { MessageTemplateController } from "./message-template.controller";

const router: Router = Router();

applyRoute(router, "get", "/", asController(MessageTemplateController), "list");
applyRoute(router, "get", "/:id", asController(MessageTemplateController), "getById");
applyRoute(router, "post", "/", asController(MessageTemplateController), "create");
applyRoute(router, "put", "/:id", asController(MessageTemplateController), "update");
applyRoute(router, "delete", "/:id", asController(MessageTemplateController), "delete");

export { router as messageTemplateRoutes };
export default router;
