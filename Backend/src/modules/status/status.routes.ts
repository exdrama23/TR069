import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { StatusController } from "./status.controller";

const router: Router = Router();

applyRoute(router, "get", "/", asController(StatusController), "getStatus");

export { router as statusRoutes };
export default router;
