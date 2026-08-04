import { Queue } from 'bullmq';
import { env } from '../../../config/env.config';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const taskSchedulerQueue = new Queue('scheduled-tasks', {
  connection: redisConfig,
});
