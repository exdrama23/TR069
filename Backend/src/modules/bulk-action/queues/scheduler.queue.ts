import { Queue } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerQueue } from "../../../infra/queues/registry";

export const taskSchedulerQueue = new Queue("scheduled-tasks", {
    connection: redisConfig,
});

registerQueue(taskSchedulerQueue);
