import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { BackupController } from "./backup.controller";

const router: Router = Router();

applyRoute(router, "get", "/device/:deviceId", asController(BackupController), "list");
applyRoute(router, "post", "/request", asController(BackupController), "request");
applyRoute(router, "post", "/mass-backup", asController(BackupController), "massBackup");
applyRoute(router, "get", "/download-url/:id", asController(BackupController), "getDownloadUrl");
applyRoute(router, "post", "/restore/:id", asController(BackupController), "restore");

export { router as backupRoutes };
export default router;
