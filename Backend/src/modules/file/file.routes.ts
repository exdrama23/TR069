import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { FileController } from "./file.controller";

const router: Router = Router();

applyRoute(router, "post", "/", asController(FileController), "create");
applyRoute(router, "get", "/", asController(FileController), "list");
applyRoute(router, "delete", "/:id", asController(FileController), "delete");

export { router as fileRoutes };
export default router;
