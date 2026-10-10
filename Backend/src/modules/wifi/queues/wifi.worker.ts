import "reflect-metadata";
import { Worker, Job } from "bullmq";
import { container } from "../../../core/di/container";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import { WifiGenieAdapter } from "../adapters/wifi-genie.adapter";
import { buildWifiParameters, isTr181Device } from "../builders/wifi-parameter.builder";

export const wifiWorker = new Worker(
    "wifi-config-queue",
    async (job: Job) => {
        const { deviceId, radioSettings, accessPointSettings } = job.data;

        try {
            const adapter = container.resolve(WifiGenieAdapter);
            const device = await adapter.fetchRawDevice(deviceId);
            const isTr181 = isTr181Device(device);
            const parameters = buildWifiParameters({
                radioSettings,
                accessPointSettings,
                isTr181,
            });

            if (parameters.length === 0) {
                return { status: "skipped", message: "No parameters to update" };
            }

            logger.info(
                { deviceId, jobId: job.id, model: isTr181 ? "TR-181" : "TR-098", paramCount: parameters.length },
                "Applying Wi-Fi configuration (worker via adapter+builder)",
            );

            const response = await adapter.setParameters(deviceId, parameters);

            return { status: "success", taskId: response._id };
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            if (message.includes("offline") || message.includes("unreachable")) {
                logger.warn({ deviceId, jobId: job.id }, "Device is offline, job will be retried");
                throw new Error("Device unreachable");
            }
            logger.error({ error, deviceId, jobId: job.id }, "Failed to apply Wi-Fi configuration");
            throw error;
        }
    },
    {
        connection: redisConfig,
        concurrency: 5,
    },
);

wifiWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Wi-Fi Config Job Failed");
    if (job) {
        emitDeviceEvent(job.data.deviceId, "wifi:config:failed", {
            jobId: job.id,
            deviceId: job.data.deviceId,
            status: "failed",
            error: err.message,
        });
    }
});

wifiWorker.on("completed", job => {
    logger.info({ jobId: job.id }, "Wi-Fi Config Job Completed");
    emitDeviceEvent(job.data.deviceId, "wifi:config:completed", {
        jobId: job.id,
        deviceId: job.data.deviceId,
        status: "success",
        taskId: job.data.taskId,
    });
});

registerWorker(wifiWorker);
