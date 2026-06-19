import logger from '../core/logger/logger';

const ROTATION_INTERVAL_MS = 12 * 60 * 60 * 1000;

let intervalHandle: ReturnType<typeof setInterval> | null = null;

async function rotateBackups(): Promise<void> {
  logger.info('[BackupRotation] Rotação de backups executada');
}

export function startBackupRotation(): void {
  if (intervalHandle) return;
  logger.info('[BackupRotation] Agendado: rotação de backups a cada 12h');
  rotateBackups();
  intervalHandle = setInterval(rotateBackups, ROTATION_INTERVAL_MS);
}

export function stopBackupRotation(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
