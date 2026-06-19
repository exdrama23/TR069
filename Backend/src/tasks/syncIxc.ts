import logger from '../core/logger/logger';

const SYNC_INTERVAL_MS = 5 * 60 * 1000;

let intervalHandle: ReturnType<typeof setInterval> | null = null;

async function syncIxc(): Promise<void> {
  logger.info('[SyncIXC] Sincronia IXC executada');
}

export function startIxcSync(): void {
  if (intervalHandle) return;
  logger.info(`[SyncIXC] Agendado: sincronia IXC a cada ${SYNC_INTERVAL_MS / 1000}s`);
  syncIxc();
  intervalHandle = setInterval(syncIxc, SYNC_INTERVAL_MS);
}

export function stopIxcSync(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
