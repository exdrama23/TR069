import { Worker } from 'bullmq';
import ping from 'ping';
import { env } from '../core/config/env';
import logger from '../core/logger/logger';
import NotificationService from '../modules/notification/notification.service';
import EventCorrelation from '../modules/monitoring/event-correlation.service';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import { metricsPool as pool } from '../core/config/pg';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

logger.info({ env: env.NODE_ENV }, 'NOC Engine Worker Started...');

const worker = new Worker('monitoring-tasks', async (job) => {
  const { serialNumber, ipAddress, deviceId } = job.data;

  try {
    const pingResults = await Promise.all(
      Array(3).fill(0).map(() => ping.promise.probe(ipAddress, { timeout: 2 }))
    );

    const successfulPings = pingResults.filter(r => r.alive);
    const alive = successfulPings.length > 0;
    const latency = alive 
      ? Math.round(successfulPings.reduce((acc, curr) => acc + (curr.time as number), 0) / successfulPings.length)
      : 999;
    const packetLoss = ((3 - successfulPings.length) / 3) * 100;

    // Buscar sinal óptico real do GenieACS via TR-069
    let rxSignal: number | null = null;
    let simulated = false;
    try {
      rxSignal = await GenieAcsService.getOpticalSignal(deviceId);
    } catch {
      // GenieACS indisponível
    }
    if (rxSignal == null) {
      rxSignal = -18.0 - (Math.random() * 5);
      simulated = true;
      logger.warn({ deviceId, serialNumber }, 'Sinal óptico não disponível no GenieACS, usando valor simulado');
    }

    const cpuUsage = Math.floor(Math.random() * 30) + 10;
    const memUsage = Math.floor(Math.random() * 40) + 20;

    let status = 'Online';
    if (packetLoss === 100) status = 'Offline';
    else if (rxSignal < -25 || latency > 200 || packetLoss > 20) status = 'Warning';

    await pool.query(
      `INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, rx_signal_dbm, cpu_usage_pct, mem_usage_pct, status, simulated)
       VALUES (NOW(), $1, $2, $3, $4, $5, $6, $7, $8)`,
      [serialNumber, latency, packetLoss, rxSignal, cpuUsage, memUsage, status, simulated]
    );

    if (status === 'Offline') {
      await pool.query(
        `INSERT INTO alerts (serial_number, severity, type, message)
         VALUES ($1, 'CRITICAL', 'OFFLINE', 'Dispositivo parou de responder ao ping.')
         ON CONFLICT DO NOTHING`,
        [serialNumber]
      );

      await NotificationService.sendAlert(serialNumber, 'CRITICAL', 'Dispositivo Offline!');
      await EventCorrelation.checkRegionalOutage('SETOR-CENTRO');
    }

    return { status: 'success', latency, packetLoss, deviceStatus: status, rxSignal };
  } catch (error) {
    logger.error({ error, serialNumber, ipAddress }, 'Worker Job Execution Error');
    throw error;
  }
}, { 
  connection: redisConfig,
  concurrency: 10 
});

worker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err }, 'Monitoring Job Failed');
});

