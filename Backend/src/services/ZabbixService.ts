import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

class ZabbixService {
  
  static async sendMetric(host: string, key: string, value: any) {
    try {
      console.log(`Sending to Zabbix [${host}] ${key}=${value}`);
      return true;
    } catch (error) {
      console.error('Zabbix Error [sendMetric]:', error);
      throw error;
    }
  }

  
  static async getTraffic(hostId: string) {
    try {
      
      
      
      
      return {
        rx: Math.random() * 100, 
        tx: Math.random() * 15   
      };
    } catch (error) {
      console.error('Zabbix Error [getTraffic]:', error);
      return { rx: 0, tx: 0 };
    }
  }

  static async getHistory(hostId: string) {
    try {
      
      return Array.from({ length: 12 }, (_, i) => ({
        time: `${i * 2}:00`,
        value: -18 - (Math.random() * 4)
      }));
    } catch (error) {
      console.error('Zabbix Error [getHistory]:', error);
      return [];
    }
  }
}

export default ZabbixService;
