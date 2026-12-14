import { container } from "../../../core/di/container";
import { GenieNbiAdapter, type GenieTaskResult } from "../../../integrations/genieacs/genie-nbi.adapter";
import logger from "../../../core/logger/logger";
import AuditLog from "../../audit/audit.model";

export interface ScheduledTaskJobData {
    deviceId: string;
    action: string;
    timestamp?: string;
    objectName?: string;
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
}

export interface ScheduledTaskJobLike {
    id?: string;
    data: ScheduledTaskJobData;
}

export interface ScheduledTaskDeps {
    genieAdapter?: Pick<GenieNbiAdapter, "createTask" | "upgradeFirmware">;
    createAuditLog?: (entry: Record<string, unknown>) => Promise<unknown>;
}

export async function processScheduledTaskJob(
    job: ScheduledTaskJobLike,
    deps: ScheduledTaskDeps = {},
): Promise<{ status: "success"; action: string; detail: string } | undefined> {
    const { deviceId, action, objectName, fileUrl, fileName, fileSize } = job.data;

    if (!deviceId) {
        logger.warn({ jobId: job.id, data: job.data }, "Scheduled job skipped: no deviceId");
        return;
    }

    const genieAdapter = deps.genieAdapter ?? container.resolve(GenieNbiAdapter);
    const createAuditLog = deps.createAuditLog ?? AuditLog.create.bind(AuditLog);

    logger.info({ deviceId, action, jobId: job.id }, "Processing scheduled task");

    try {
        let result: GenieTaskResult;

        switch (action) {
            case "reboot":
                result = await genieAdapter.createTask(deviceId, { name: "reboot" });
                break;
            case "sync":
            case "refreshObject":
                result = await genieAdapter.createTask(deviceId, {
                    name: "refreshObject",
                    objectName: objectName ?? "",
                });
                break;
            case "factory_reset":
                result = await genieAdapter.createTask(deviceId, { name: "factoryReset" });
                break;
            case "firmware_update":
                if (!fileUrl || !fileName || typeof fileSize !== "number" || fileSize <= 0) {
                    throw new Error("Parâmetros de firmware obrigatórios ausentes (fileUrl, fileName, fileSize)");
                }
                result = await genieAdapter.upgradeFirmware(deviceId, fileUrl, fileSize, fileName);
                break;
            default:
                throw new Error(`Ação agendada desconhecida: ${action}`);
        }

        await createAuditLog({
            deviceId,
            serialNumber: "Scheduled",
            action: `Scheduled ${action}`,
            details: `Tarefa agendada executada: ${action} (${result.detail})`,
            user: "System (Scheduler)",
            status: "Sucesso",
            timestamp: new Date(),
        });

        return { status: "success", action, detail: result.detail };
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        logger.error({ error, deviceId, action, jobId: job.id }, "Scheduled task failed");

        try {
            await createAuditLog({
                deviceId: deviceId || "unknown",
                serialNumber: "Scheduled",
                action: `Scheduled ${action || "unknown"}`,
                details: `Falha na execução agendada: ${errorMessage}`,
                user: "System (Scheduler)",
                status: "Falha",
                timestamp: new Date(),
            });
        } catch (auditError) {
            logger.error({ auditError, jobId: job.id }, "Failed to create audit log for scheduled task failure");
        }

        throw error;
    }
}
