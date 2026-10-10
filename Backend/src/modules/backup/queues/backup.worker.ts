import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import { BackupService } from "../backup.service";

export const massBackupWorker = new Worker(
    "mass-backup-queue",
    async (job: Job) => {
        const { deviceId, requestedBy } = job.data;

        try {
            logger.info({ deviceId }, "Iniciando backup massivo agendado");

            // O BackupService já cuida de criar o registro e disparar a task no ACS
            await BackupService.requestBackup(deviceId, requestedBy || "system-scheduler", "SCHEDULED");

            return { status: "requested", deviceId };
        } catch (error: unknown) {
            logger.error(
                { error: error instanceof Error ? error.message : error, deviceId },
                "Falha no backup massivo",
            );
            throw error;
        }
    },
    {
        connection: redisConfig,
        concurrency: 1, // Um por um para respeitar o rate limit por minuto se necessário, ou controlado pelo scheduler
        limiter: {
            max: 50,
            duration: 60000, // Máximo 50 backups por minuto por worker
        },
    },
);

massBackupWorker.on("completed", job => {
    logger.info({ jobId: job.id, deviceId: job.data.deviceId }, "Backup Job Completed");
    emitDeviceEvent(job.data.deviceId, "backup:completed", {
        jobId: job.id,
        deviceId: job.data.deviceId,
        status: "success",
    });
});

massBackupWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Backup Job Failed");
    if (job) {
        emitDeviceEvent(job.data.deviceId, "backup:failed", {
            jobId: job.id,
            deviceId: job.data.deviceId,
            status: "failed",
            error: err.message,
        });
    }
});

registerWorker(massBackupWorker);
