import { Queue } from 'bullmq';
import redisConfig from '../infra/redis/config';
import { registerQueue } from '../infra/queues/registry';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import type { GenieAcsDevice } from '../modules/cpe/types/genie-acs-device.type';
import logger from '../core/logger/logger';

const MONITORING_INTERVAL_MS = 5 * 60 * 1000;

export const monitoringQueue = new Queue('monitoring-tasks', {
  connection: redisConfig,
});

let intervalHandle: ReturnType<typeof setInterval> | null = null;
let startupTimerHandle: ReturnType<typeof setTimeout> | null = null;

function extractValidIpAddress(device: GenieAcsDevice): string | null {
  const ip =
    device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value ||
    device['Device.PPP.Interface.1.IPCP.LocalIPAddress']?._value ||
    device['Device.IP.Interface.1.IPv4Address.1.IPAddress']?._value ||
    null;

  if (!ip || ip === '127.0.0.1') return null;
  return ip;
}

export async function enqueueAllDevicesForMonitoring(): Promise<void> {
  try {
    const devices = await GenieAcsService.getDevices({});
    if (!Array.isArray(devices) || devices.length === 0) {
      logger.warn('[MonitoringSchedule] Nenhum dispositivo encontrado no GenieACS para monitorar');
      return;
    }

    const jobs = devices.flatMap((device: GenieAcsDevice) => {
      const ipAddress = extractValidIpAddress(device);
      if (!ipAddress) return [];

      const serialNumber = device.DeviceID?.SerialNumber || device._id;
      return [
        {
          name: 'monitor',
          data: { serialNumber, ipAddress, deviceId: device._id },
          opts: {
            jobId: `monitor-${serialNumber}-${Date.now()}`,
            removeOnComplete: true,
            removeOnFail: false,
          },
        },
      ];
    });

    if (jobs.length === 0) {
      logger.warn('[MonitoringSchedule] Nenhum dispositivo com IP WAN válido encontrado para monitorar');
      return;
    }

    await monitoringQueue.addBulk(jobs);
    logger.info({ count: jobs.length }, '[MonitoringSchedule] Dispositivos enfileirados para monitoramento');
  } catch (error) {
    logger.error({ error }, '[MonitoringSchedule] Erro ao enfileirar dispositivos');
  }
}

export function startMonitoringSchedule(): void {
  if (intervalHandle || startupTimerHandle) return;
  logger.info(`[MonitoringSchedule] Agendado: a cada ${MONITORING_INTERVAL_MS / 1000}s`);

  const STARTUP_DELAY_MS = 10_000;
  startupTimerHandle = setTimeout(() => {
    startupTimerHandle = null;
    enqueueAllDevicesForMonitoring();
    intervalHandle = setInterval(enqueueAllDevicesForMonitoring, MONITORING_INTERVAL_MS);
  }, STARTUP_DELAY_MS);
}

export function stopMonitoringSchedule(): void {
  if (startupTimerHandle) {
    clearTimeout(startupTimerHandle);
    startupTimerHandle = null;
  }
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}

registerQueue(monitoringQueue);
