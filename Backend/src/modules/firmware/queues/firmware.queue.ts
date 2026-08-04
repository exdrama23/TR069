import { Queue } from 'bullmq';
import { env } from '../../../config/env.config';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const firmwareUpdateQueue = new Queue('firmware-update-queue', {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 60000, // 1 minuto de backoff para evitar flood
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
