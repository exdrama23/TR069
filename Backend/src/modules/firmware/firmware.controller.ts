import type { Request, Response } from "express";
import { FirmwareService } from "./firmware.service";
import { firmwareUpdateQueue } from "./queues/firmware.queue";
import AuditLog from "../audit/audit.model";
import { success, created } from "../../core/utils/response";
import { Auth, RateLimit, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { ValidationError } from "../../core/utils/errorClasses";
import { firmwareUploadSchema, bulkFirmwareUpdateSchema } from "./dto/firmware.schema";
import type { BulkFirmwareUpdateInput } from "./dto/firmware.schema";
import { AuthRequest } from "../../core/middleware/types";

interface FirmwareUploadBody {
    vendor: string;
    productClass: string;
    hardwareVersion: string;
    softwareVersion: string;
    md5Checksum: string;
    uploadedBy?: string;
}

export class FirmwareController {
    @Auth()
    @RequirePermissions(PERMISSIONS.FIRMWARE_MANAGE)
    @RateLimit({ windowMs: 5 * 60 * 1000, max: 3, message: "Muitas operações de firmware. Limite: 3/5min." })
    @Validate(firmwareUploadSchema, "body")
    static async uploadMetadata(req: Request, res: Response) {
        const file = (req as Request & { file?: Express.Multer.File }).file;
        if (!file) throw new ValidationError("No file uploaded");

        const { vendor, productClass, hardwareVersion, softwareVersion, md5Checksum } = req.body as FirmwareUploadBody;
        const uploadedBy: string =
            (req.body.uploadedBy as string | undefined) ?? (req as AuthRequest).user?.email ?? "admin";

        const firmware = await FirmwareService.uploadMetadata(
            vendor,
            productClass,
            hardwareVersion,
            softwareVersion,
            md5Checksum,
            file,
            uploadedBy,
        );

        return created(res, {
            message: "Firmware metadata registered successfully",
            firmwareId: firmware._id,
        });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.FIRMWARE_VIEW)
    static async list(req: Request, res: Response) {
        const firmwares = await FirmwareService.list();
        return success(res, firmwares);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.FIRMWARE_MANAGE)
    @RateLimit({ windowMs: 5 * 60 * 1000, max: 3, message: "Muitas operações de firmware. Limite: 3/5min." })
    @Validate(bulkFirmwareUpdateSchema, "body")
    static async bulkUpdate(req: Request, res: Response) {
        const { firmwareId, deviceIds } = req.body as BulkFirmwareUpdateInput;

        const validationErrors: string[] = [];
        for (const deviceId of deviceIds) {
            try {
                await FirmwareService.validateUpgrade(deviceId, firmwareId);
            } catch (error: unknown) {
                validationErrors.push(`${deviceId}: ${error instanceof Error ? error.message : String(error)}`);
            }
        }

        if (validationErrors.length > 0) {
            throw new ValidationError(`Falha na validação: ${validationErrors.join("; ")}`);
        }

        const jobs = deviceIds.map(deviceId => ({
            name: "firmware-upgrade",
            data: { deviceId, firmwareId },
            opts: {
                jobId: `fw-${firmwareId}-${deviceId}`,
                removeOnComplete: true,
            },
        }));

        await firmwareUpdateQueue.addBulk(jobs);

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "BULK-FW",
            action: "Bulk Firmware Upgrade Started",
            details: `Disparada atualização para ${deviceIds.length} dispositivos. ID Firmware: ${firmwareId}`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return success(res, { message: "Atualização em massa enfileirada com sucesso", count: deviceIds.length });
    }
}
