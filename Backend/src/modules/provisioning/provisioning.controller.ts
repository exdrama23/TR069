import type { Request, Response } from "express";
import logger from "../../core/logger/logger";
import { ProvisioningService } from "./provisioning.service";
import ProvisioningPreset from "./provisioning.model";
import { success, created } from "../../core/utils/response";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";
import { presetSchema } from "./dto/provisioning.schema";
import type { PresetInput } from "./dto/provisioning.schema";

export class ProvisioningController {
    @Auth()
    @RequirePermissions(PERMISSIONS.PROVISIONING_MANAGE)
    @Validate(presetSchema, "body")
    static async create(req: Request, res: Response) {
        const data = req.body as PresetInput;
        const preset = new ProvisioningPreset({
            ...data,
            createdBy: "admin",
        });
        await preset.save();
        await ProvisioningService.syncWithAcs(preset._id.toString());
        return created(res, preset);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.PROVISIONING_VIEW)
    static async list(req: Request, res: Response) {
        const presets = await ProvisioningPreset.find().sort({ priority: -1 });
        return success(res, presets);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.PROVISIONING_MANAGE)
    static async toggle(req: Request, res: Response) {
        const { id } = req.params;
        const preset = await ProvisioningPreset.findById(id);
        if (!preset) throw new NotFoundError("Preset");

        preset.enabled = !preset.enabled;
        await preset.save();
        await ProvisioningService.syncWithAcs(preset._id.toString());

        return success(res, preset);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.PROVISIONING_MANAGE)
    static async delete(req: Request, res: Response) {
        const id = req.params.id as string;
        if (!id) throw new ValidationError("ID é obrigatório");
        const preset = await ProvisioningPreset.findById(id);
        if (!preset) throw new NotFoundError("Preset");

        await ProvisioningService.deletePreset(id);
        return success(res, { message: "Preset removido com sucesso" });
    }

    static async handleAcsHook(req: Request, res: Response) {
        const { deviceId, event, serialNumber } = req.body;

        if (event === "0 BOOTSTRAP" || event === "1 BOOT") {
            ProvisioningService.processInitialProvisioning(deviceId, serialNumber).catch(err =>
                logger.error({ error: err }, "Background Provisioning Error"),
            );
        }

        res.status(200).send();
    }
}
