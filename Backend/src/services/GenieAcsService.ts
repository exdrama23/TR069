import axios from 'axios';
import { env } from '../config/env';
import logger from './logger';

const axiosConfig: any = {
  baseURL: env.GENIEACS_URL,
  timeout: 30000,
};

if (env.GENIEACS_USER) {
  axiosConfig.auth = {
    username: env.GENIEACS_USER,
    password: env.GENIEACS_PASS || '',
  };
}

const nbi = axios.create(axiosConfig);

class GenieAcsService {
  static async getDevices(query: any = {}) {
    try {
      const response = await nbi.get('/devices', { params: { query: JSON.stringify(query) } });
      return response.data;
    } catch (error) {
      logger.error({ error, query }, 'GenieACS Error [getDevices]');
      throw error;
    }
  }

  static async reboot(deviceId: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'reboot'
      });
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch (error) {
      try {
        const response = await nbi.post(`/devices/${deviceId}/tasks`, { name: 'reboot' });
        return { status: 'queued', detail: 'Agendado (Fila)', data: response.data };
      } catch (queueError) {
        logger.error({ queueError, deviceId }, 'GenieACS Error [reboot]');
        throw queueError;
      }
    }
  }

  static async setParameter(deviceId: string, parameter: string, value: string) {
    const payload = {
      name: 'setParameterValues',
      parameterValues: [[parameter, value]] // Usando formato [nome, valor] como no WifiService
    };
    
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch (error) {
      try {
        const response = await nbi.post(`/devices/${deviceId}/tasks`, payload);
        return { status: 'queued', detail: 'Agendado (Fila)', data: response.data };
      } catch (queueError) {
        logger.error({ queueError, deviceId, parameter }, 'GenieACS Error [setParameter]');
        throw queueError;
      }
    }
  }

  static async setMultipleParameters(deviceId: string, parameterValues: [string, string][]) {
    const payload = {
      name: 'setParameterValues',
      parameterValues
    };
    
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch (error) {
      try {
        const response = await nbi.post(`/devices/${deviceId}/tasks`, payload);
        return { status: 'queued', detail: 'Agendado (Fila)', data: response.data };
      } catch (queueError) {
        logger.error({ queueError, deviceId, parameterValues }, 'GenieACS Error [setMultipleParameters]');
        throw queueError;
      }
    }
  }

  static async refreshObject(deviceId: string, objectPath: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'refreshObject',
        objectName: objectPath
      });
      return response.data;
    } catch (error) {
      const response = await nbi.post(`/devices/${deviceId}/tasks`, {
        name: 'refreshObject',
        objectName: objectPath
      });
      return response.data;
    }
  }

  static async getConnectedDevices(deviceId: string) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: [
            'InternetGatewayDevice.LANDevice.1.Hosts.Host.*',
            'Device.Hosts.Host.*',
            'InternetGatewayDevice.LANDevice.1.WLANConfiguration.*.AssociatedDevice.*',
            'Device.WiFi.AccessPoint.*.AssociatedDevice.*'
          ].join(',')
        }
      });
      return response.data[0] || null;
    } catch (error) {
      logger.error({ error, deviceId }, 'GenieACS Error [getConnectedDevices]');
      throw error;
    }
  }

  static async getDevicePorts(deviceId: string) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: [
            'InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.*',
            'Device.Ethernet.Interface.*',
            'InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.*',
            'Device.Ethernet.Link.*'
          ].join(',')
        }
      });
      return response.data[0] || null;
    } catch (error) {
      logger.error({ error, deviceId }, 'GenieACS Error [getDevicePorts]');
      throw error;
    }
  }

  static async getDiagnosticResults(deviceId: string, projection: string[]) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: projection.join(',')
        }
      });
      return response.data[0] || null;
    } catch (error) {
      logger.error({ error, deviceId, projection }, 'GenieACS Error [getDiagnosticResults]');
      throw error;
    }
  }
}

export default GenieAcsService;
