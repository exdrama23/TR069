import { Router } from "express";
import multer from "multer";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { authMiddleware } from "../../core/middleware/auth";
import { csrfMiddleware } from "../../core/middleware/csrf";
import { requirePermissions } from "../../core/middleware/applyRoute";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { CsvImportController } from "./csv-import.controller";

// Memória (sem resíduo em disco) + teto de 5MB (~50k linhas).
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
});

const router: Router = Router();

// Multipart não passa pelo @Validate de body — validação rola no service.
router.post(
    "/preview",
    authMiddleware,
    csrfMiddleware,
    requirePermissions(PERMISSIONS.CSV_IMPORT_MANAGE),
    upload.single("file"),
    (req, res, next) => {
    CsvImportController.preview(req, res).catch(next);
});
applyRoute(router, "post", "/confirm", asController(CsvImportController), "confirm");
applyRoute(router, "get", "/status/:jobId", asController(CsvImportController), "status");

export { router as csvImportRoutes };
export default router;
