import { Queue } from 'bullmq';
import { env } from '../../../config/env.config';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const templateConfigQueue = new Queue('template-config-queue', {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
