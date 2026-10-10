import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import AuditLog from "../../audit/audit.model";
import GenieAcsService from "../../../integrations/genieacs/genieacs.service";

export const bulkActionWorker = new Worker(
    "bulk-action-queue",
    async (job: Job) => {
        const { bulkActionId, deviceId, payload } = job.data;

        try {
            logger.info({ bulkActionId, deviceId }, "Executando ação em massa no dispositivo");

            const result = await GenieAcsService.setMultipleParameters(deviceId, [[payload, JSON.stringify({})]]);

            await AuditLog.create({
                deviceId,
                serialNumber: deviceId,
                action: "Bulk Action Executed",
                details: `Ação em massa ${bulkActionId} executada no dispositivo.`,
                user: "system-worker",
                timestamp: new Date(),
            });

            return { deviceId, status: "success", detail: result.detail };
        } catch (error: unknown) {
            logger.error(
                { error: error instanceof Error ? error.message : error, deviceId, bulkActionId },
                "Erro no Worker de Ação em Massa",
            );
            throw error;
        }
    },
    {
        connection: redisConfig,
        concurrency: 10,
    },
);

bulkActionWorker.on("completed", async (job: Job) => {
    const { deviceId, bulkActionId } = job.data;
    logger.info({ jobId: job.id, deviceId }, "Ação em massa concluída no dispositivo");
    emitDeviceEvent(deviceId, "bulk-action:completed", {
        jobId: job.id,
        deviceId,
        status: "success",
        bulkActionId,
    });
});

bulkActionWorker.on("failed", async (job: Job<Record<string, unknown>> | undefined, err: Error) => {
    const deviceId = job?.data?.deviceId;
    const bulkActionId = job?.data?.bulkActionId;
    logger.error({ jobId: job?.id, deviceId, err: err.message }, "Ação em massa falhou no dispositivo");
    if (deviceId) {
        emitDeviceEvent(String(deviceId), "bulk-action:failed", {
            jobId: job?.id ?? "unknown",
            deviceId: String(deviceId),
            status: "failed",
            error: err.message,
            bulkActionId: bulkActionId ? String(bulkActionId) : undefined,
        });
    }
});

registerWorker(bulkActionWorker);
