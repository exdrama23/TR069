import type { Request, Response } from "express";
import { AuditService } from "./audit.service";
import { success } from "../../core/utils/response";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";

export class AuditController {
    @Auth()
    @RequirePermissions(PERMISSIONS.AUDIT_VIEW)
    static async getAll(req: Request, res: Response) {
        const logs = await AuditService.getAll();
        return success(res, logs);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.AUDIT_VIEW)
    static async getByDevice(req: Request, res: Response) {
        const deviceId = req.params.deviceId as string;
        const logs = await AuditService.getByDevice(deviceId);
        return success(res, logs);
    }
}
