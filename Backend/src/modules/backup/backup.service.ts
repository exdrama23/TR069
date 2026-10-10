import CpeBackup from "./backup.model";
import GenieAcsService from "../../integrations/genieacs/genieacs.service";
import AuditLog from "../audit/audit.model";
import logger from "../../core/logger/logger";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";
import path from "path";
import fs from "fs/promises";

const BACKUP_STORAGE_DIR = path.join(process.cwd(), "storage", "backups");

export class BackupService {
    /**
     * Dispara um novo backup para uma CPE
     */
    static async requestBackup(deviceId: string, userId: string, triggerType: "MANUAL" | "SCHEDULED" = "MANUAL") {
        const device = await GenieAcsService.getDeviceSummary(deviceId);
        if (!device) throw new NotFoundError("CPE");

        const serialNumber = device.DeviceID?.SerialNumber || "UNKNOWN";
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const fileName = `BACKUP_${serialNumber}_${timestamp}.cfg`;

        const backup = new CpeBackup({
            deviceId,
            serialNumber,
            fileName,
            fileUrl: `PENDING_SYNC`,
            triggerType,
            status: "PENDING",
            requestedBy: userId,
        });
        await backup.save();

        logger.info({ deviceId, fileName }, "Disparando tarefa de upload de configuração");
        const result = await GenieAcsService.requestBackup(deviceId, fileName);

        await AuditLog.create({
            deviceId,
            serialNumber,
            action: "Backup Requested",
            details: `Solicitado upload de configuração (${triggerType}). Task ID: ${result.data?._id || "N/A"}`,
            user: userId,
            timestamp: new Date(),
        });

        return backup;
    }

    /**
     * Sincroniza o backup do GenieACS FS para o armazenamento local permanente
     */
    static async syncFileToS3(backupId: string) {
        const backup = await CpeBackup.findById(backupId);
        if (!backup) return;

        try {
            logger.info({ backupId, fileName: backup.fileName }, "Iniciando sincronização GenieACS -> local storage");

            const fileBuffer = await GenieAcsService.downloadFile(backup.fileName);
            await fs.mkdir(BACKUP_STORAGE_DIR, { recursive: true });
            const localPath = path.join(BACKUP_STORAGE_DIR, backup.fileName);
            await fs.writeFile(localPath, fileBuffer);

            backup.status = "COMPLETED";
            backup.fileUrl = localPath;
            backup.fileSize = fileBuffer.length;
            backup.completedAt = new Date();
            await backup.save();

            // Remove do GenieACS para poupar disco
            await GenieAcsService.deleteFileFromACS(backup.fileName);

            logger.info({ backupId, size: fileBuffer.length }, "Sincronização concluída e ficheiro removido do ACS");
        } catch (error) {
            backup.status = "FAILED";
            await backup.save();
            logger.error({ error, backupId }, "Falha na sincronização do backup");
        }
    }

    /**
     * Gera caminho local para download do arquivo de backup
     */
    static async getSecureDownloadUrl(backupId: string) {
        const backup = await CpeBackup.findById(backupId);
        if (!backup || backup.status !== "COMPLETED") throw new NotFoundError("Backup");

        return backup.fileUrl;
    }

    /**
     * Restaura um backup específico para a CPE
     */
    static async restoreBackup(backupId: string, userId: string) {
        const backup = await CpeBackup.findById(backupId);
        if (!backup || backup.status !== "COMPLETED") throw new NotFoundError("Backup");

        logger.info({ deviceId: backup.deviceId, backupId }, "Iniciando restauração de backup");
        const result = await GenieAcsService.restoreBackup(backup.deviceId, backup.fileUrl, backup.fileName);

        await AuditLog.create({
            deviceId: backup.deviceId,
            serialNumber: backup.serialNumber,
            action: "Backup Restore Started",
            details: `Restauração do arquivo ${backup.fileName} iniciada.`,
            user: userId,
            timestamp: new Date(),
        });

        return result;
    }

    static async listBackupsByDevice(deviceId: string) {
        return CpeBackup.find({ deviceId }).sort({ createdAt: -1 });
    }
}
