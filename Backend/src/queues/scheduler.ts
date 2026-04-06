import { Queue } from 'bullmq';
import dotenv from 'dotenv';
import GenieAcsService from '../services/GenieAcsService';

dotenv.config();

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

const monitoringQueue = new Queue('monitoring-tasks', { connection: redisConfig });


export const scheduleMonitoringJobs = async () => {
  try {
    const devices = await GenieAcsService.getDevices();
    
    console.log(`[Scheduler] Agendando monitoramento para ${devices.length} dispositivos...`);

    for (const device of devices) {
      const serialNumber = device.DeviceID?.SerialNumber;
      const ipAddress = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
      
      
      await monitoringQueue.add('check-connectivity', 
        { serialNumber, ipAddress, deviceId: device._id },
        { jobId: `check-${serialNumber}-${Date.now()}`, removeOnComplete: true }
      );
    }
  } catch (error) {
    console.error('[Scheduler] Erro ao agendar jobs:', error);
  }
};


if (process.argv[2] === '--run') {
  scheduleMonitoringJobs();
}
