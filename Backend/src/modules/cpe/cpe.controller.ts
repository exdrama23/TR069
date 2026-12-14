import type { Request, Response } from "express";
import { success, created } from "../../core/utils/response";
import { Auth, RateLimit, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { qs } from "../../core/utils/query";
import { AuthRequest } from "../../core/middleware/types";
import { container } from "../../core/di/container";
import { CpeQueryService } from "./services/cpe-query.service";
import { CpeCommandService } from "./services/cpe-command.service";
import { CpeDeviceService } from "./cpe-device.service";
import { createCpeSchema, scheduleTaskBodySchema, updateCpeSchema } from "./dto/cpe.schema";
import type { UpdateCpeInput } from "./dto/cpe.schema";

export class CpeController {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getAll(req: Request, res: Response) {
        const { serialNumber, model, firmware, status, ipAddress, pppoeUser, wanMac, productClass, hardwareVersion } =
            req.query as Record<string, string | undefined>;

        const cpes = await container.resolve(CpeQueryService).list({
            serialNumber,
            model,
            firmware,
            status,
            ipAddress,
            pppoeUser,
            wanMac,
            productClass,
            hardwareVersion,
        });

        return success(res, cpes);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getById(req: Request, res: Response) {
        const id = qs(req.params.id);
        const cpe = await container.resolve(CpeQueryService).getById(id);
        return success(res, cpe);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_MANAGE)
    @Validate(createCpeSchema, "body")
    static async create(req: Request, res: Response) {
        const { serialNumber, modelName, ipAddress, pppoeUser } = req.body;
        const userEmail = (req as AuthRequest).user?.email || "unknown";

        const result = await container.resolve(CpeCommandService).create({
            serialNumber,
            modelName,
            ipAddress,
            pppoeUser,
            userEmail,
        });

        return created(res, result);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_MANAGE)
    @Validate(updateCpeSchema, "body")
    static async update(req: Request, res: Response) {
        const id = qs(req.params.id);
        const result = await container
            .resolve(CpeCommandService)
            .update(id, req.body as UpdateCpeInput, (req as AuthRequest).user?.email || "unknown");
        return success(res, result, "Dispositivo atualizado com sucesso");
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_MANAGE)
    static async deleteCpe(req: Request, res: Response) {
        const id = qs(req.params.id);
        const result = await container
            .resolve(CpeCommandService)
            .delete(id, (req as AuthRequest).user?.email || "unknown");
        return success(res, result, "Dispositivo removido");
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    @RateLimit({ windowMs: 1 * 60 * 1000, max: 10, message: "Muitas ações neste dispositivo. Limite: 10/minuto." })
    static async reboot(req: Request, res: Response) {
        const id = qs(req.params.id);
        const userEmail = (req as AuthRequest).user?.email || "admin";
        const result = await CpeDeviceService.reboot(id, userEmail);
        return success(res, result, result.message, 202);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    @RateLimit({ windowMs: 1 * 60 * 1000, max: 10, message: "Muitas ações neste dispositivo. Limite: 10/minuto." })
    static async sync(req: Request, res: Response) {
        const id = qs(req.params.id);
        const userEmail = (req as AuthRequest).user?.email || "admin";
        const result = await CpeDeviceService.sync(id, userEmail);
        return success(res, result, result.message, 202);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getHealth(req: Request, res: Response) {
        const id = qs(req.params.id);
        const health = await container.resolve(CpeQueryService).getHealth(id);
        return success(res, health);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getLogs(req: Request, res: Response) {
        const id = qs(req.params.id);
        const logs = await CpeDeviceService.getLogs(id);
        return success(res, logs);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    @Validate(scheduleTaskBodySchema, "body")
    static async scheduleTask(req: Request, res: Response) {
        const { deviceId, action, time } = req.body;
        const userEmail = (req as AuthRequest).user?.email || "admin";
        const result = await CpeDeviceService.scheduleTask({ deviceId, action, time, userEmail });
        return success(res, result, result.message, 202);
    }
}

export default CpeController;
