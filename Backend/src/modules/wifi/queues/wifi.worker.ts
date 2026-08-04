import { Worker, Job } from 'bullmq';
import { env } from '../../../config/env.config';
import logger from '../../../core/logger/logger';
import { emitDeviceEvent } from '../../../core/sockets';
import axios, { AxiosError } from 'axios';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

const nbiClient = axios.create({
  baseURL: env.GENIEACS_URL,
  timeout: 60000,
  ...(env.GENIEACS_USER && {
    auth: {
      username: env.GENIEACS_USER,
      password: env.GENIEACS_PASS || '',
    },
  }),
});

export const wifiWorker = new Worker('wifi-config-queue', async (job: Job) => {
  const { deviceId, radioSettings, accessPointSettings } = job.data;

  try {
    // 1. Detectar qual modelo de dados o dispositivo utiliza
    const deviceResponse = await nbiClient.get(`/devices`, {
      params: {
        query: JSON.stringify({ _id: deviceId }),
        projection: 'Device.WiFi,InternetGatewayDevice.LANDevice.1.WLANConfiguration'
      }
    });

    const device = deviceResponse.data[0];
    if (!device) throw new Error('Device not found');

    const isTr181 = !!device.Device?.WiFi;
    const parameters: [string, any, string][] = [];

    if (isTr181) {
      // --- Lógica TR-181 ---
      if (radioSettings) {
        const idx = radioSettings.radioIndex;
        parameters.push([`Device.WiFi.Radio.${idx}.Enable`, radioSettings.enable, 'xsd:boolean']);
        parameters.push([`Device.WiFi.Radio.${idx}.AutoChannelEnable`, radioSettings.autoChannel, 'xsd:boolean']);
        parameters.push([`Device.WiFi.Radio.${idx}.OperatingChannelBandwidth`, radioSettings.bandwidth, 'xsd:string']);
        parameters.push([`Device.WiFi.Radio.${idx}.TransmitPower`, Math.round(radioSettings.transmitPower), 'xsd:unsignedInt']);

        if (!radioSettings.autoChannel && radioSettings.channel) {
          parameters.push([`Device.WiFi.Radio.${idx}.Channel`, radioSettings.channel, 'xsd:unsignedInt']);
        }
      }

      if (accessPointSettings) {
        const idx = accessPointSettings.apIndex;
        parameters.push([`Device.WiFi.SSID.${idx}.SSID`, accessPointSettings.ssid, 'xsd:string']);
        parameters.push([`Device.WiFi.AccessPoint.${idx}.SSIDAdvertisementEnabled`, accessPointSettings.ssidAdvertisementEnabled, 'xsd:boolean']);
        parameters.push([`Device.WiFi.AccessPoint.${idx}.Security.ModeEnabled`, accessPointSettings.securityMode, 'xsd:string']);

        if (accessPointSettings.password) {
          parameters.push([`Device.WiFi.AccessPoint.${idx}.Security.KeyPassphrase`, accessPointSettings.password, 'xsd:string']);
        }
      }
    } else {
      // --- Lógica TR-098 (Fallback) ---
      // No TR-098, rádio e SSID costumam estar no mesmo objeto WLANConfiguration
      const idx = radioSettings?.radioIndex || accessPointSettings?.apIndex;
      if (idx) {
        const basePath = `InternetGatewayDevice.LANDevice.1.WLANConfiguration.${idx}`;
        
        if (radioSettings) {
          parameters.push([`${basePath}.Enable`, radioSettings.enable, 'xsd:boolean']);
          parameters.push([`${basePath}.AutoChannelEnable`, radioSettings.autoChannel, 'xsd:boolean']);
          if (!radioSettings.autoChannel && radioSettings.channel) {
            parameters.push([`${basePath}.Channel`, radioSettings.channel, 'xsd:unsignedInt']);
          }
        }

        if (accessPointSettings) {
          parameters.push([`${basePath}.SSID`, accessPointSettings.ssid, 'xsd:string']);
          parameters.push([`${basePath}.SSIDAdvertisementEnabled`, accessPointSettings.ssidAdvertisementEnabled, 'xsd:boolean']);
          
          if (accessPointSettings.password) {
            // TR-098 password path pode variar, mas KeyPassphrase é o padrão
            parameters.push([`${basePath}.KeyPassphrase`, accessPointSettings.password, 'xsd:string']);
          }
        }
      }
    }

    if (parameters.length === 0) {
      return { status: 'skipped', message: 'No parameters to update' };
    }

    logger.info({ deviceId, jobId: job.id, model: isTr181 ? 'TR-181' : 'TR-098' }, 'Applying Wi-Fi configuration');

    const response = await nbiClient.post(`/devices/${deviceId}/tasks?connection_request`, {
      name: 'setParameterValues',
      parameterValues: parameters
    });

    return { status: 'success', taskId: response.data._id };

  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      if (axiosError.response?.status === 409) {
        logger.warn({ deviceId, jobId: job.id }, 'Device is offline, job will be retried');
        throw new Error('Device unreachable');
      }
    }
    logger.error({ error, deviceId, jobId: job.id }, 'Failed to apply Wi-Fi configuration');
    throw error;
  }
}, {
  connection: redisConfig,
  concurrency: 5,
});

wifiWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, 'Wi-Fi Config Job Failed');
  if (job) {
    emitDeviceEvent(job.data.deviceId, 'wifi:config:failed', {
      jobId: job.id,
      deviceId: job.data.deviceId,
      status: 'failed',
      error: err.message,
    });
  }
});

wifiWorker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Wi-Fi Config Job Completed');
  emitDeviceEvent(job.data.deviceId, 'wifi:config:completed', {
    jobId: job.id,
    deviceId: job.data.deviceId,
    status: 'success',
    taskId: job.data.taskId,
  });
});
