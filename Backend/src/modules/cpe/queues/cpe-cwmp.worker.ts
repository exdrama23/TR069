import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import { processCpeCwmpJob, type CpeCwmpJobData } from "./cpe-cwmp.processor";

export const cpeCwmpWorker = new Worker<CpeCwmpJobData>(
    "cpe-cwmp-tasks",
    async (job: Job<CpeCwmpJobData>) => {
        return processCpeCwmpJob(job);
    },
    {
        connection: redisConfig,
        concurrency: 5,
    },
);

cpeCwmpWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "CPE CWMP Job Failed");
    if (job) {
        emitDeviceEvent(job.data.deviceId, "cpe:cwmp:failed", {
            jobId: job.id,
            deviceId: job.data.deviceId,
            action: job.data.action,
            status: "failed",
            error: err.message,
        });
    }
});

cpeCwmpWorker.on("completed", job => {
    logger.info({ jobId: job.id, action: job.data.action }, "CPE CWMP Job Completed");
    emitDeviceEvent(job.data.deviceId, "cpe:cwmp:completed", {
        jobId: job.id,
        deviceId: job.data.deviceId,
        action: job.data.action,
        status: "success",
    });
});

logger.info("CPE CWMP Worker started");

registerWorker(cpeCwmpWorker);
