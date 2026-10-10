import { Queue } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerQueue } from "../../../infra/queues/registry";

export const wifiConfigQueue = new Queue("wifi-config-queue", {
    connection: redisConfig,
    defaultJobOptions: {
        attempts: 5,
        backoff: {
            type: "exponential",
            delay: 10000,
        },
        removeOnComplete: true,
        removeOnFail: false,
    },
});

registerQueue(wifiConfigQueue);
