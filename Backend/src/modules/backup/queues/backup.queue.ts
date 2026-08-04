import { Queue } from 'bullmq';
import { env } from '../../../config/env.config';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const massBackupQueue = new Queue('mass-backup-queue', {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 300000, // 5 minutos entre tentativas massivas
    },
    removeOnComplete: true,
  },
});
