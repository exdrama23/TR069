import { Queue, Worker, Job } from 'bullmq';
import redisConfig from '../core/config/redis';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import logger from '../core/logger/logger';


export const RETRY_QUEUE_NAME = 'retry_queue';


export const retryQueue = new Queue(RETRY_QUEUE_NAME, {
  connection: redisConfig as any,
});


export const worker = new Worker(
  RETRY_QUEUE_NAME,
  async (job: Job) => {
    const { deviceId, action } = job.data;
    logger.info(`Processing retry job ${job.id} for device ${deviceId} [${action}]`);

    try {
      if (action === 'reboot') {
        await GenieAcsService.reboot(deviceId);
      }
      
    } catch (error) {
      logger.error(`Job ${job.id} failed: ${error}`);
      throw error; 
    }
  },
  { connection: redisConfig as any }
);

worker.on('completed', (job) => {
  logger.info(`Job ${job.id} completed successfully!`);
});

worker.on('failed', (job, err) => {
  logger.error(`Job ${job?.id} failed with error: ${err.message}`);
});
