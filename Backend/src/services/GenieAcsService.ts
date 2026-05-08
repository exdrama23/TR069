import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const axiosConfig: any = {
  baseURL: process.env.GENIEACS_URL || '',
};

if (process.env.GENIEACS_USER) {
  axiosConfig.auth = {
    username: process.env.GENIEACS_USER,
    password: process.env.GENIEACS_PASS || '',
  };
}

const nbi = axios.create(axiosConfig);

class GenieAcsService {
  static async getDevices(query: any = {}) {
    try {
      const response = await nbi.get('/devices', { params: { query: JSON.stringify(query) } });
      return response.data;
    } catch (error) {
      console.error('GenieACS Error [getDevices]:', error);
      throw error;
    }
  }

  static async reboot(deviceId: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'reboot'
      });
      return response.data;
    } catch (error) {
      console.error('GenieACS Error [reboot]:', error);
      throw error;
    }
  }

  static async setParameter(deviceId: string, parameter: string, value: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'setParameterValues',
        parameterValues: [[parameter, value, 'xsd:string']]
      });
      return response.data;
    } catch (error) {
      console.error('GenieACS Error [setParameter]:', error);
      throw error;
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
      console.error('GenieACS Error [refreshObject]:', error);
      throw error;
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
      console.error('GenieACS Error [getConnectedDevices]:', error);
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
      console.error('GenieACS Error [getDevicePorts]:', error);
      throw error;
    }
  }
}

export default GenieAcsService;
