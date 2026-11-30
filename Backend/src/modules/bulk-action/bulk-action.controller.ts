import type { Request, Response } from "express";
import { BulkActionService } from "./bulk-action.service";
import { qs } from "../../core/utils/query";
import { success, created } from "../../core/utils/response";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { ValidationError } from "../../core/utils/errorClasses";
import { createBulkActionSchema } from "./dto/bulk-action.schema";
import { AuthRequest } from "../../core/middleware/types";

export class BulkActionController {
    @Auth()
    @RequirePermissions(PERMISSIONS.BULK_ACTION_MANAGE)
    @Validate(createBulkActionSchema, "body")
    static async create(req: Request, res: Response) {
        const action = await BulkActionService.create(req.body, (req as AuthRequest).user?.email || "unknown");
        return created(res, action);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.BULK_ACTION_VIEW)
    static async list(req: Request, res: Response) {
        const actions = await BulkActionService.list();
        return success(res, actions);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.BULK_ACTION_MANAGE)
    static async delete(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID is required");
        await BulkActionService.delete(id);
        return success(res, { message: "Bulk action deleted" });
    }
}
