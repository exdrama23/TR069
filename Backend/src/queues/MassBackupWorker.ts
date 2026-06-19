import { Worker, Job } from 'bullmq';
import { env } from '../core/config/env';
import logger from '../core/logger/logger';
import { BackupService } from '../modules/backup/backup.service';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const massBackupWorker = new Worker('mass-backup-queue', async (job: Job) => {
  const { deviceId, requestedBy } = job.data;

  try {
    logger.info({ deviceId }, 'Iniciando backup massivo agendado');
    
    // O BackupService já cuida de criar o registro e disparar a task no ACS
    await BackupService.requestBackup(deviceId, requestedBy || 'system-scheduler', 'SCHEDULED');
    
    return { status: 'requested', deviceId };
  } catch (error: any) {
    logger.error({ error: error.message, deviceId }, 'Falha no backup massivo');
    throw error;
  }
}, {
  connection: redisConfig,
  concurrency: 1, // Um por um para respeitar o rate limit por minuto se necessário, ou controlado pelo scheduler
  limiter: {
    max: 50,
    duration: 60000 // Máximo 50 backups por minuto por worker
  }
});
