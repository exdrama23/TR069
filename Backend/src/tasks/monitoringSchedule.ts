import { Queue } from 'bullmq';
import redisConfig from '../infra/redis/config';
import { registerQueue } from '../infra/queues/registry';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import type { GenieAcsDevice } from '../modules/cpe/types/genie-acs-device.type';
import logger from '../core/logger/logger';

const MONITORING_INTERVAL_MS = 5 * 60 * 1000;

const monitoringQueue = new Queue('monitoring-tasks', {
  connection: redisConfig,
});

let intervalHandle: ReturnType<typeof setInterval> | null = null;

async function enqueueAllDevicesForMonitoring(): Promise<void> {
  try {
    const devices = await GenieAcsService.getDevices({});
    if (!Array.isArray(devices) || devices.length === 0) {
      logger.warn('[MonitoringSchedule] Nenhum dispositivo encontrado no GenieACS para monitorar');
      return;
    }

    const jobs = devices.map((device: GenieAcsDevice) => {
      const serialNumber = device.DeviceID?.SerialNumber || device._id;
      const ipAddress =
        device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value ||
        device['Device.IP.Interface.1.IPv4Address.1.IPAddress']?._value ||
        '127.0.0.1';

      return {
        name: 'monitor',
        data: { serialNumber, ipAddress, deviceId: device._id },
        opts: {
          jobId: `monitor-${serialNumber}-${Date.now()}`,
          removeOnComplete: true,
          removeOnFail: false,
        },
      };
    });

    await monitoringQueue.addBulk(jobs);
    logger.info({ count: jobs.length }, '[MonitoringSchedule] Dispositivos enfileirados para monitoramento');
  } catch (error) {
    logger.error({ error }, '[MonitoringSchedule] Erro ao enfileirar dispositivos');
  }
}

export function startMonitoringSchedule(): void {
  if (intervalHandle) return;
  logger.info(`[MonitoringSchedule] Agendado: a cada ${MONITORING_INTERVAL_MS / 1000}s`);

  // Aguardar 10s antes da primeira execução para dar tempo ao GenieACS mock Docker inicializar
  const STARTUP_DELAY_MS = 10_000;
  setTimeout(() => {
    enqueueAllDevicesForMonitoring();
    intervalHandle = setInterval(enqueueAllDevicesForMonitoring, MONITORING_INTERVAL_MS);
  }, STARTUP_DELAY_MS);
}

export function stopMonitoringSchedule(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}

registerQueue(monitoringQueue);
