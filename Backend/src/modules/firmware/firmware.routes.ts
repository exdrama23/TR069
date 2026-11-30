import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { FirmwareController } from "./firmware.controller";
import { authMiddleware } from "../../core/middleware/auth";
import { csrfMiddleware } from "../../core/middleware/csrf";
import { requirePermissions } from "../../core/middleware/applyRoute";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { asController } from "../../core/middleware/types";
import multer from "multer";

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/firmwares/");
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    },
});

const upload = multer({ storage });

const router: Router = Router();

applyRoute(router, "get", "/", asController(FirmwareController), "list");
router.post(
    "/upload",
    authMiddleware,
    csrfMiddleware,
    requirePermissions(PERMISSIONS.FIRMWARE_MANAGE),
    upload.single("file"),
    (req, res, next) => {
    FirmwareController.uploadMetadata(req, res).catch(next);
});
applyRoute(router, "post", "/bulk-update", asController(FirmwareController), "bulkUpdate");

export { router as firmwareRoutes };
export default router;
