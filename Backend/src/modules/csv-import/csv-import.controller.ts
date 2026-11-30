import type { Request, Response } from "express";
import { CsvImportService } from "./csv-import.service";
import { qs } from "../../core/utils/query";
import { success, created } from "../../core/utils/response";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { ValidationError } from "../../core/utils/errorClasses";
import { confirmCsvImportSchema } from "./dto/csv-import.schema";
import { AuthRequest } from "../../core/middleware/types";

type MulterRequest = Request & { file?: Express.Multer.File };

export class CsvImportController {
    @Auth()
    @RequirePermissions(PERMISSIONS.CSV_IMPORT_MANAGE)
    static async preview(req: Request, res: Response) {
        const file = (req as MulterRequest).file;
        const result = await CsvImportService.preview(file, file?.originalname || "upload.csv");
        return success(res, result);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CSV_IMPORT_MANAGE)
    @Validate(confirmCsvImportSchema, "body")
    static async confirm(req: Request, res: Response) {
        const { previewId } = req.body as { previewId: string };
        const result = await CsvImportService.confirm(previewId, (req as AuthRequest).user?.email || "unknown");
        return created(res, result);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CSV_IMPORT_VIEW)
    static async status(req: Request, res: Response) {
        const jobId = qs(req.params.jobId);
        if (!jobId) throw new ValidationError("jobId é obrigatório");
        const result = await CsvImportService.jobStatus(jobId);
        return success(res, result);
    }
}
