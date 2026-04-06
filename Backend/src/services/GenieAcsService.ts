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
}

export default GenieAcsService;
