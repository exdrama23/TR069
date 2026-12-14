import { Queue } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerQueue } from "../../../infra/queues/registry";
import type { CpeCwmpJobData } from "./cpe-cwmp.processor";

export const cpeCwmpQueue = new Queue<CpeCwmpJobData>("cpe-cwmp-tasks", {
    connection: redisConfig,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000,
        },
        removeOnComplete: true,
        removeOnFail: false,
    },
});

registerQueue(cpeCwmpQueue);
