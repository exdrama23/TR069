import logger from '../core/logger/logger';
import { startLogCleanup, stopLogCleanup } from './cleanupLogs';
import { startIxcSync, stopIxcSync } from './syncIxc';
import { startBackupRotation, stopBackupRotation } from './backupRotation';
import { startMonitoringSchedule, stopMonitoringSchedule } from './monitoringSchedule';
import { startBulkActionScheduler, stopBulkActionScheduler } from './bulkActionScheduler';

export function startScheduledTasks(): void {
  startLogCleanup();
  startIxcSync();
  startBackupRotation();
  startMonitoringSchedule();
  startBulkActionScheduler();

  logger.info('[Tasks] Todas as tarefas agendadas iniciadas');
}

export function stopScheduledTasks(): void {
  stopLogCleanup();
  stopIxcSync();
  stopBackupRotation();
  stopMonitoringSchedule();
  stopBulkActionScheduler();
  logger.info('[Tasks] Todas as tarefas agendadas paradas');
}
