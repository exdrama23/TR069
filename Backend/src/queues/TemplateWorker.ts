import { Worker, Job } from 'bullmq';
import { env } from '../core/config/env';
import logger from '../core/logger/logger';
import { TemplateService } from '../modules/template/template.service';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import AuditLog from '../shared/models/AuditLog';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const templateWorker = new Worker('template-config-queue', async (job: Job) => {
  const { deviceId, templateId, dynamicVariables } = job.data;

  try {
    // 1. Processa o template com as variáveis reais
    const { template, parsedParameters } = await TemplateService.buildConfig(templateId, dynamicVariables);

    // 2. Aplica ao dispositivo via GenieACS
    logger.info({ deviceId, template: template.name }, 'Aplicando Golden Config via Fila');
    const result = await GenieAcsService.applyTemplateToDevice(deviceId, parsedParameters);

    // 3. Auditoria
    await AuditLog.create({
      deviceId,
      serialNumber: deviceId, // No Worker temos apenas o ID interno por padrão
      action: 'Apply Golden Config',
      details: `Template "${template.name}" aplicado via fila. Status: ${result.detail}`,
      user: 'system-worker',
      timestamp: new Date(),
    });

    return result;
  } catch (error: any) {
    logger.error({ error: error.message, deviceId, templateId }, 'Erro no Worker de Template');
    throw error;
  }
}, {
  connection: redisConfig,
  concurrency: 15, // Processa até 15 aplicações simultâneas
});

templateWorker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Aplicação de Template concluída');
});

templateWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, 'Aplicação de Template falhou');
});
