import BulkAction from '../modules/bulk-action/bulk-action.model';
import { bulkActionQueue } from '../modules/bulk-action/queues/bulk-action.queue';
import logger from '../core/logger/logger';

const BULK_ACTION_INTERVAL_MS = 30 * 1000;

let intervalHandle: ReturnType<typeof setInterval> | null = null;

async function processPendingBulkActions(): Promise<void> {
  try {
    const pendingActions = await BulkAction.find({ status: 'Programado' });

    if (pendingActions.length === 0) return;

    logger.info({ count: pendingActions.length }, '[BulkActionScheduler] Ações pendentes encontradas');

    for (const action of pendingActions) {
      try {
        action.status = 'Em Execução';
        await action.save();

        const jobs = action.deviceIds.map(deviceId => ({
          name: 'execute-bulk-action',
          data: {
            bulkActionId: action._id,
            deviceId,
            payload: action.payload,
          },
          opts: {
            jobId: `bulk-${action._id}-${deviceId}-${Date.now()}`,
            removeOnComplete: true,
          },
        }));

        await bulkActionQueue.addBulk(jobs);

        logger.info({ actionId: action._id, deviceCount: action.deviceIds.length }, '[BulkActionScheduler] Ação enfileirada');
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error({ error: message, actionId: action._id }, '[BulkActionScheduler] Erro ao processar ação');
        action.status = 'Falha';
        await action.save();
      }
    }
  } catch (error) {
    logger.error({ error }, '[BulkActionScheduler] Erro no scheduler');
  }
}

async function checkCompletedActions(): Promise<void> {
  try {
    const runningActions = await BulkAction.find({ status: 'Em Execução' });

    if (runningActions.length === 0) return;

    // Busca única fora do loop: antes era um fetch completo por ação em execução.
    const jobs = await bulkActionQueue.getJobs(['completed', 'failed']);

    for (const action of runningActions) {
      const relatedJobs = jobs.filter(j => j.data.bulkActionId === String(action._id));
      const completedCount = relatedJobs.filter(j => j.finishedOn !== undefined && j.failedReason === undefined).length;
      const failedCount = relatedJobs.filter(j => j.failedReason !== undefined).length;

      if (completedCount + failedCount >= action.deviceIds.length) {
        action.status = failedCount > 0 ? 'Falha' : 'Concluído';
        await action.save();
        logger.info({ actionId: action._id, status: action.status }, '[BulkActionScheduler] Ação finalizada');
      }
    }
  } catch (error) {
    logger.error({ error }, '[BulkActionScheduler] Erro ao verificar ações concluídas');
  }
}

export function startBulkActionScheduler(): void {
  if (intervalHandle) return;
  logger.info(`[BulkActionScheduler] Agendado: a cada ${BULK_ACTION_INTERVAL_MS / 1000}s`);
  processPendingBulkActions();
  intervalHandle = setInterval(async () => {
    await processPendingBulkActions();
    await checkCompletedActions();
  }, BULK_ACTION_INTERVAL_MS);
}

export function stopBulkActionScheduler(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
