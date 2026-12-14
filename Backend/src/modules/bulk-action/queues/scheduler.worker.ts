import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import { processScheduledTaskJob, type ScheduledTaskJobData } from "./scheduler.processor";

export const schedulerWorker = new Worker<ScheduledTaskJobData>(
    "scheduled-tasks",
    async (job: Job<ScheduledTaskJobData>) => {
        return processScheduledTaskJob(job);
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
