import { Queue } from 'bullmq';
import { env } from '../core/config/env';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const taskSchedulerQueue = new Queue('scheduled-tasks', {
  connection: redisConfig,
});
