import { Worker, Job } from 'bullmq';
import redisConfig from '../../../infra/redis/config';
import { registerWorker } from '../../../infra/queues/registry';
import logger from '../../../core/logger/logger';
import { emitDeviceEvent } from '../../../core/sockets';
import { FirmwareService } from '../firmware.service';
import GenieAcsService from '../../../integrations/genieacs/genieacs.service';
import AuditLog from '../../audit/audit.model';

// Verifica se está dentro da Janela de Manutenção (02h às 05h)
const isMaintenanceWindow = () => {
  const hour = new Date().getHours();
  return hour >= 2 && hour < 5;
};

// Calcula o delay para a próxima janela (02:00 do dia seguinte ou hoje)
const getDelayUntilNextWindow = () => {
  const now = new Date();
  const nextWindow = new Date();
  nextWindow.setHours(2, 0, 0, 0);

  if (now.getHours() >= 5) {
    nextWindow.setDate(nextWindow.getDate() + 1);
  } else if (now.getHours() < 2) {
    // Já é o mesmo dia
  } else {
    return 0; // Estamos na janela
  }

  return nextWindow.getTime() - now.getTime();
};

export const firmwareWorker = new Worker('firmware-update-queue', async (job: Job) => {
  const { deviceId, firmwareId } = job.data;

  try {
    // 1. Verificação de Janela
    if (!isMaintenanceWindow()) {
      const delay = getDelayUntilNextWindow();
      logger.info({ deviceId, delay }, 'Fora da janela de manutenção. Reagendando...');
      await job.updateProgress(0);
      // Re-enfileira com delay (BullMQ move para 'delayed' e processa depois)
      // Note: O BullMQ v4+ permite usar job.moveToDelayed ou apenas falhar e deixar o backoff agir,
      // mas aqui vamos usar uma abordagem de re-enfileiramento manual ou delay específico se suportado.
      // Para este MVP, vamos apenas lançar um erro específico ou reagendar se a regra for rígida.
      throw new Error(`RETRY_LATER: Janela fechada. Delay sugerido: ${delay}ms`);
    }

    // 2. Validação Anti-Brick (Redundante por segurança)
    const { firmware } = await FirmwareService.validateUpgrade(deviceId, firmwareId);

    // 3. Execução no GenieACS
    logger.info({ deviceId, firmware: firmware.fileName }, 'Iniciando download de firmware via TR-069');
    const result = await GenieAcsService.upgradeFirmware(
      deviceId,
      firmware.fileUrl,
      firmware.fileSize,
      firmware.fileName
    );

    // 4. Audit Log
    await AuditLog.create({
      deviceId,
      serialNumber: result.data?._id || 'UNKNOWN',
      action: 'Firmware Upgrade Triggered',
      details: `Firmware ${firmware.softwareVersion} disparado via Fila. Status: ${result.detail}`,
      user: 'system-worker',
      timestamp: new Date(),
    });

    return result;
  } catch (error: unknown) {
    logger.error({ error: error instanceof Error ? error.message : error, deviceId }, 'Erro no Worker de Firmware');
    throw error;
  }
}, {
  connection: redisConfig,
  concurrency: 50, // Lotes de 50 dispositivos simultâneos no NBI
});

firmwareWorker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Job de Firmware concluído com sucesso');
  emitDeviceEvent(job.data.deviceId, 'firmware:upgrade:completed', {
    jobId: job.id,
    deviceId: job.data.deviceId,
    status: 'success',
  });
});

firmwareWorker.on('failed', (job, err) => {
  if (err.message.includes('RETRY_LATER')) {
    logger.info({ jobId: job?.id }, 'Job adiado para a janela de manutenção');
  } else {
    logger.error({ jobId: job?.id, err: err.message }, 'Job de Firmware falhou');
  }
  if (job) {
    emitDeviceEvent(job.data.deviceId, 'firmware:upgrade:failed', {
      jobId: job.id,
      deviceId: job.data.deviceId,
      status: 'failed',
      error: err.message,
    });
  }
});

registerWorker(firmwareWorker);
