import type { Request, Response } from "express";
import { AuditService } from "./audit.service";
import { success } from "../../core/utils/response";
import { Auth } from "../../core/middleware/routeConfig";

export class AuditController {
    @Auth()
    static async getAll(req: Request, res: Response) {
        const logs = await AuditService.getAll();
        return success(res, logs);
    }

    @Auth()
    static async getByDevice(req: Request, res: Response) {
        const deviceId = req.params.deviceId as string;
        const logs = await AuditService.getByDevice(deviceId);
        return success(res, logs);
    }
}
