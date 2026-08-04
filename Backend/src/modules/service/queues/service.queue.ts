import { Queue } from 'bullmq';
import { env } from '../../../config/env.config';

export const serviceQueue = new Queue('service-tasks', {
  connection: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
  },
});
