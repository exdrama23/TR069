import { Worker, Job } from 'bullmq';
import { env } from '../core/config/env';
import logger from '../core/logger/logger';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import ServiceInstance from '../shared/models/ServiceInstance';
import ServiceDefinition from '../shared/models/ServiceDefinition';
import { prepareExecution } from '../modules/service/script-engine/execution.service';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

export const serviceWorker = new Worker('service-tasks', async (job: Job) => {
  const { instanceId } = job.data;

  const instance = await ServiceInstance.findById(instanceId);
  if (!instance) throw new Error(`Instance ${instanceId} not found`);

  const definition = await ServiceDefinition.findById(instance.definitionId);
  if (!definition) throw new Error(`Definition ${instance.definitionId} not found`);

  instance.status = 'running';
  instance.startedAt = new Date();
  instance.logs.push({ time: new Date(), message: 'Processando instância...' });
  await instance.save();

  try {
    const language = definition.language || 'javascript';
    const variableValues = instance.variableValues || {};

    const executionResult = prepareExecution({
      language,
      script: definition.script,
      variables: variableValues,
    });

    if (!executionResult.success) {
      for (const err of executionResult.errors) {
        instance.logs.push({
          time: new Date(),
          message: `ERRO de validação (linha ${err.line}): ${err.message}`,
        });
      }
      instance.status = 'failed';
      instance.completedAt = new Date();
      instance.logs.push({ time: new Date(), message: 'Instância falhou devido a erros de validação.' });
      await instance.save();
      return { status: 'failed', instanceId, errors: executionResult.errors };
    }

    for (const task of executionResult.tasks) {
      try {
        const result = await GenieAcsService.setParameter(instance.deviceId, task.path, task.value);
        instance.logs.push({
          time: new Date(),
          message: `✓ ${task.path} = ${task.value} (${result.detail})`,
        });
      } catch (err: any) {
        instance.logs.push({
          time: new Date(),
          message: `✗ ${task.path} = ${task.value} — ERRO: ${err.message}`,
        });
      }
    }

    instance.status = 'success';
    instance.completedAt = new Date();
    instance.logs.push({ time: new Date(), message: 'Instância concluída com sucesso.' });
    await instance.save();

    return { status: 'success', instanceId };
  } catch (error: any) {
    instance.status = 'failed';
    instance.completedAt = new Date();
    instance.logs.push({ time: new Date(), message: `FALHA: ${error.message}` });
    await instance.save();

    logger.error({ error, instanceId }, 'Service Worker execution failed');
    throw error;
  }
}, {
  connection: redisConfig,
  concurrency: 5,
});

serviceWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, 'Service Task Job Failed');
});

serviceWorker.on('completed', (job) => {
  logger.info({ jobId: job.id, instanceId: job.data.instanceId }, 'Service Task Job Completed');
});

logger.info('Service Worker started');
