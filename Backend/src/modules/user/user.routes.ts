import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { UserController } from "./user.controller";

const router: Router = Router();

applyRoute(router, "get", "/", asController(UserController), "list");
applyRoute(router, "post", "/", asController(UserController), "create");
applyRoute(router, "put", "/:id", asController(UserController), "update");
applyRoute(router, "delete", "/:id", asController(UserController), "remove");
applyRoute(router, "get", "/levels", asController(UserController), "listAccessLevels");

export { router as userRoutes };
export default router;
