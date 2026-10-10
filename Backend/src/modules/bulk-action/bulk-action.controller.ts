import type { Request, Response } from "express";
import { BulkActionService } from "./bulk-action.service";
import { qs } from "../../core/utils/query";
import { success, created } from "../../core/utils/response";
import { Auth, Validate } from "../../core/middleware/routeConfig";
import { ValidationError } from "../../core/utils/errorClasses";
import { createBulkActionSchema } from "./dto/bulk-action.schema";
import { AuthRequest } from "../../core/middleware/types";

export class BulkActionController {
    @Auth()
    @Validate(createBulkActionSchema, "body")
    static async create(req: Request, res: Response) {
        const action = await BulkActionService.create(req.body, (req as AuthRequest).user?.email || "unknown");
        return created(res, action);
    }

    @Auth()
    static async list(req: Request, res: Response) {
        const actions = await BulkActionService.list();
        return success(res, actions);
    }

    @Auth()
    static async delete(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID is required");
        await BulkActionService.delete(id);
        return success(res, { message: "Bulk action deleted" });
    }
}
