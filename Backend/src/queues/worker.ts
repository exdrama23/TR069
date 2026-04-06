import { Worker } from 'bullmq';
import { Pool } from 'pg';
import ping from 'ping';
import dotenv from 'dotenv';
import NotificationService from '../services/NotificationService';
import EventCorrelation from '../services/EventCorrelation';

dotenv.config();

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'tr069_metrics',
  password: 'postgres',
  port: 5432,
});

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

console.log(' NOC Engine Worker Started...');

const worker = new Worker('monitoring-tasks', async (job) => {
  const { serialNumber, ipAddress, deviceId } = job.data;
  
  try {
    
    
    const isMockFailure = ipAddress === '1.1.1.1';
    const probe = isMockFailure ? { alive: false, time: 999 } : await ping.promise.probe(ipAddress, { timeout: 2 });
    
    const latency = probe.alive ? Math.round(probe.time as number) : 999;
    const packetLoss = probe.alive ? 0 : 100;

    
    const rxSignal = -18.0 - (Math.random() * 5); 
    const cpuUsage = Math.floor(Math.random() * 30) + 10;
    const memUsage = Math.floor(Math.random() * 40) + 20;

    let status = 'Online';
    if (packetLoss === 100) status = 'Offline';
    else if (rxSignal < -25 || latency > 200) status = 'Warning';

    
    await pool.query(
      `INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, rx_signal_dbm, cpu_usage_pct, mem_usage_pct, status)
       VALUES (NOW(), $1, $2, $3, $4, $5, $6, $7)`,
      [serialNumber, latency, packetLoss, rxSignal, cpuUsage, memUsage, status]
    );

    
    if (packetLoss === 100) {
      await pool.query(
        `INSERT INTO alerts (serial_number, severity, type, message)
         VALUES ($1, 'CRITICAL', 'OFFLINE', 'Dispositivo parou de responder ao ping.')
         ON CONFLICT DO NOTHING`,
        [serialNumber]
      );
      
      await NotificationService.sendAlert(serialNumber, 'CRITICAL', 'Dispositivo Offline!');
      
      
      await EventCorrelation.checkRegionalOutage('SETOR-CENTRO');
    }

    return { status: 'success', latency, packetLoss };
  } catch (error) {
    console.error(`Worker Error [${serialNumber}]:`, error);
    throw error;
  }
}, { connection: redisConfig });

worker.on('failed', (job, err) => {
  console.error(`Job failed: ${job?.id}`, err);
});
