import { Worker, Job } from 'bullmq';
import { env } from '../core/config/env';
import logger from '../core/logger/logger';
import AuditLog from '../shared/models/AuditLog';
import GenieAcsService from '../integrations/genieacs/genieacs.service';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const bulkActionWorker = new Worker('bulk-action-queue', async (job: Job) => {
  const { bulkActionId, deviceId, payload } = job.data;

  try {
    logger.info({ bulkActionId, deviceId }, 'Executando ação em massa no dispositivo');

    const result = await GenieAcsService.setMultipleParameters(deviceId, [[payload, JSON.stringify({})]]);

    await AuditLog.create({
      deviceId,
      serialNumber: deviceId,
      action: 'Bulk Action Executed',
      details: `Ação em massa ${bulkActionId} executada no dispositivo.`,
      user: 'system-worker',
      timestamp: new Date(),
    });

    return { deviceId, status: 'success', detail: result.detail };
  } catch (error: any) {
    logger.error({ error: error.message, deviceId, bulkActionId }, 'Erro no Worker de Ação em Massa');
    throw error;
  }
}, {
  connection: redisConfig,
  concurrency: 10,
});

bulkActionWorker.on('completed', async (job: Job) => {
  const { deviceId } = job.data;
  logger.info({ jobId: job.id, deviceId }, 'Ação em massa concluída no dispositivo');
});

bulkActionWorker.on('failed', async (job: Job | undefined, err: Error) => {
  const deviceId = job?.data ? (job.data as any).deviceId : undefined;
  logger.error({ jobId: job?.id, deviceId, err: err.message }, 'Ação em massa falhou no dispositivo');
});
