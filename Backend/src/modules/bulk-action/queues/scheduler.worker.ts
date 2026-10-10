import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import GenieAcsService from "../../../integrations/genieacs/genieacs.service";
import AuditLog from "../../audit/audit.model";

export const schedulerWorker = new Worker(
    "scheduled-tasks",
    async (job: Job) => {
        const { deviceId, action } = job.data;

        if (!deviceId) {
            logger.warn({ jobId: job.id, data: job.data }, "Scheduled job skipped: no deviceId");
            return;
        }

        logger.info({ deviceId, action, jobId: job.id }, "Processing scheduled task");

        try {
            let result;

            switch (action) {
                case "reboot":
                    result = await GenieAcsService.createTask(deviceId, { name: "reboot" });
                    break;
                case "sync":
                    result = await GenieAcsService.createTask(deviceId, { name: "refreshObject", objectName: "" });
                    break;
                case "factory_reset":
                    result = await GenieAcsService.createTask(deviceId, { name: "factoryReset" });
                    break;
                case "firmware_update":
                    result = await GenieAcsService.createTask(deviceId, {
                        name: "download",
                        fileType: "1 Firmware Upgrade Image",
                    });
                    break;
                default:
                    throw new Error(`Unknown scheduled action: ${action}`);
            }

            await AuditLog.create({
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
                await AuditLog.create({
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
    },
    {
        connection: redisConfig,
        concurrency: 3,
    },
);

schedulerWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Scheduled Task Job Failed");
    if (job) {
        emitDeviceEvent(job.data.deviceId, "task:failed", {
            jobId: job.id,
            deviceId: job.data.deviceId,
            status: "failed",
            error: err.message,
            action: job.data.action,
        });
    }
});

schedulerWorker.on("completed", job => {
    logger.info({ jobId: job.id, action: job.data.action }, "Scheduled Task Job Completed");
    emitDeviceEvent(job.data.deviceId, "task:completed", {
        jobId: job.id,
        deviceId: job.data.deviceId,
        status: "success",
        action: job.data.action,
    });
});

logger.info("Scheduler Worker started");

registerWorker(schedulerWorker);
