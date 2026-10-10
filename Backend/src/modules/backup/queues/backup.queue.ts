import { Queue } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerQueue } from "../../../infra/queues/registry";

export const massBackupQueue = new Queue("mass-backup-queue", {
    connection: redisConfig,
    defaultJobOptions: {
        attempts: 2,
        backoff: {
            type: "exponential",
            delay: 300000, // 5 minutos entre tentativas massivas
        },
        removeOnComplete: true,
    },
});

registerQueue(massBackupQueue);
