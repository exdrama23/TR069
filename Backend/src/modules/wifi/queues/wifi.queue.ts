import { Queue } from 'bullmq';
import { env } from '../../../config/env.config';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const wifiConfigQueue = new Queue('wifi-config-queue', {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 10000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
