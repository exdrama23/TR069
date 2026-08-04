import AuditLog from '../modules/audit/audit.model';
import logger from '../core/logger/logger';

const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const MAX_LOG_AGE_DAYS = 90;

let intervalHandle: ReturnType<typeof setInterval> | null = null;

async function cleanupOldLogs(): Promise<void> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - MAX_LOG_AGE_DAYS);

  try {
    const result = await AuditLog.deleteMany({ timestamp: { $lt: cutoff } });
    logger.info(`[CleanupLogs] Removidos ${result.deletedCount} logs anteriores a ${cutoff.toISOString()}`);
  } catch (err) {
    logger.error(`[CleanupLogs] Erro ao limpar logs: ${(err as Error).message}`);
  }
}

export function startLogCleanup(): void {
  if (intervalHandle) return;
  logger.info(`[CleanupLogs] Agendado: a cada ${MAX_LOG_AGE_DAYS} dias, logs com mais de ${MAX_LOG_AGE_DAYS} dias`);
  cleanupOldLogs();
  intervalHandle = setInterval(cleanupOldLogs, CLEANUP_INTERVAL_MS);
}

export function stopLogCleanup(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
