import { Queue } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerQueue } from "../../../infra/queues/registry";

export const firmwareUpdateQueue = new Queue("firmware-update-queue", {
    connection: redisConfig,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 60000, // 1 minuto de backoff para evitar flood
        },
        removeOnComplete: true,
        removeOnFail: false,
    },
});

registerQueue(firmwareUpdateQueue);
