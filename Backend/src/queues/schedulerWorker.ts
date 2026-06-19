import { Worker, Job } from 'bullmq';
import { env } from '../core/config/env';
import logger from '../core/logger/logger';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import AuditLog from '../shared/models/AuditLog';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const schedulerWorker = new Worker('scheduled-tasks', async (job: Job) => {
  const { deviceId, action } = job.data;

  if (!deviceId) {
    logger.warn({ jobId: job.id, data: job.data }, 'Scheduled job skipped: no deviceId');
    return;
  }

  logger.info({ deviceId, action, jobId: job.id }, 'Processing scheduled task');

  try {
    let result;

    switch (action) {
      case 'reboot':
        result = await GenieAcsService.createTask(deviceId, { name: 'reboot' });
        break;
      case 'sync':
        result = await GenieAcsService.createTask(deviceId, { name: 'refreshObject', objectName: '' });
        break;
      case 'factory_reset':
        result = await GenieAcsService.createTask(deviceId, { name: 'factoryReset' });
        break;
      case 'firmware_update':
        result = await GenieAcsService.createTask(deviceId, { name: 'download', fileType: '1 Firmware Upgrade Image' });
        break;
      default:
        throw new Error(`Unknown scheduled action: ${action}`);
    }

    await AuditLog.create({
      deviceId,
      serialNumber: 'Scheduled',
      action: `Scheduled ${action}`,
      details: `Tarefa agendada executada: ${action} (${result.detail})`,
      user: 'System (Scheduler)',
      status: 'Sucesso',
      timestamp: new Date()
    });

    return { status: 'success', action, detail: result.detail };
  } catch (error: any) {
    logger.error({ error, deviceId, action, jobId: job.id }, 'Scheduled task failed');

    try {
      await AuditLog.create({
        deviceId: deviceId || 'unknown',
        serialNumber: 'Scheduled',
        action: `Scheduled ${action || 'unknown'}`,
        details: `Falha na execução agendada: ${error.message}`,
        user: 'System (Scheduler)',
        status: 'Falha',
        timestamp: new Date()
      });
    } catch (auditError) {
      logger.error({ auditError, jobId: job.id }, 'Failed to create audit log for scheduled task failure');
    }

    throw error;
  }
}, {
  connection: redisConfig,
  concurrency: 3,
});

schedulerWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, 'Scheduled Task Job Failed');
});

schedulerWorker.on('completed', (job) => {
  logger.info({ jobId: job.id, action: job.data.action }, 'Scheduled Task Job Completed');
});

logger.info('Scheduler Worker started');
