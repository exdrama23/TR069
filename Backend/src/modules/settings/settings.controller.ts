import type { Request, Response } from "express";
import { SettingsService } from "./settings.service";
import { success, created } from "../../core/utils/response";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { AuthRequest } from "../../core/middleware/types";
import { updateSettingsSchema } from "./dto/settings.schema";

export class SettingsController {
    @Auth()
    @RequirePermissions(PERMISSIONS.SETTINGS_VIEW)
    static async get(req: Request, res: Response) {
        const settings = await SettingsService.get();
        return success(res, settings);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
    static async create(req: Request, res: Response) {
        const settings = await SettingsService.get();
        await SettingsService.update(req.body, (req as AuthRequest).user?.email || "unknown");
        return created(res, settings);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
    @Validate(updateSettingsSchema, "body")
    static async update(req: Request, res: Response) {
        const settings = await SettingsService.update(req.body, (req as AuthRequest).user?.email || "unknown");
        return success(res, settings);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
    static async remove(req: Request, res: Response) {
        await SettingsService.remove((req as AuthRequest).user?.email || "unknown");
        return success(res, { message: "Configurações removidas com sucesso" });
    }
}
