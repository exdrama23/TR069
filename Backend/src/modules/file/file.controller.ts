import type { Request, Response } from "express";
import { FileService } from "./file.service";
import { success, created } from "../../core/utils/response";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { AuthRequest } from "../../core/middleware/types";
import { createFileSchema } from "./dto/file.schema";

export class FileController {
    @Auth()
    @RequirePermissions(PERMISSIONS.FILE_MANAGE)
    @Validate(createFileSchema, "body")
    static async create(req: Request, res: Response) {
        const file = await FileService.create(req.body, (req as AuthRequest).user?.email || "unknown");
        return created(res, file);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.FILE_VIEW)
    static async list(req: Request, res: Response) {
        const files = await FileService.list();
        return success(res, files);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.FILE_MANAGE)
    static async delete(req: Request, res: Response) {
        await FileService.delete(req.params.id as string);
        return success(res, { message: "File deleted" });
    }
}
