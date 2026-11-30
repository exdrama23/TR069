import type { Request, Response } from "express";
import { BackupService } from "./backup.service";
import { massBackupQueue } from "./queues/backup.queue";
import { qs } from "../../core/utils/query";
import { success, created } from "../../core/utils/response";
import { Auth, RateLimit, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { ValidationError } from "../../core/utils/errorClasses";
import { requestBackupSchema, massBackupSchema } from "./dto/backup.schema";
import type { MassBackupInput } from "./dto/backup.schema";
import { AuthRequest } from "../../core/middleware/types";

export class BackupController {
    @Auth()
    @RequirePermissions(PERMISSIONS.BACKUP_MANAGE)
    @RateLimit({ windowMs: 1 * 60 * 1000, max: 5, message: "Muitas operações de backup. Limite: 5/minuto." })
    @Validate(requestBackupSchema, "body")
    static async request(req: Request, res: Response) {
        const { deviceId } = req.body as { deviceId: string };
        const backup = await BackupService.requestBackup(deviceId, "admin");
        return created(res, backup);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.BACKUP_MANAGE)
    @RateLimit({ windowMs: 1 * 60 * 1000, max: 5, message: "Muitas operações de backup. Limite: 5/minuto." })
    @Validate(massBackupSchema, "body")
    static async massBackup(req: Request, res: Response) {
        const { deviceIds } = req.body as MassBackupInput;

        const jobs = deviceIds.map((deviceId: string) => ({
            name: "mass-backup",
            data: { deviceId, requestedBy: "admin" },
            opts: {
                jobId: `mass-bw-${deviceId}-${Date.now()}`,
                removeOnComplete: true,
            },
        }));

        await massBackupQueue.addBulk(jobs);

        return success(res, { message: "Backup massivo enfileirado", count: deviceIds.length });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.BACKUP_VIEW)
    static async getDownloadUrl(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID é obrigatório");
        const url = await BackupService.getSecureDownloadUrl(id);
        return success(res, { url });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.BACKUP_MANAGE)
    @RateLimit({ windowMs: 1 * 60 * 1000, max: 5, message: "Muitas operações de backup. Limite: 5/minuto." })
    static async restore(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID é obrigatório");
        const result = await BackupService.restoreBackup(id, (req as AuthRequest).user?.email || "unknown");
        return success(res, { message: "Restauração iniciada", details: result });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.BACKUP_VIEW)
    static async list(req: Request, res: Response) {
        const deviceId = qs(req.params.deviceId);
        if (!deviceId) throw new ValidationError("deviceId é obrigatório");
        const backups = await BackupService.listBackupsByDevice(deviceId);
        return success(res, backups);
    }
}
