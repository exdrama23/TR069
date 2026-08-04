import axios from 'axios';
import { env } from '../../config/env.config';
import logger from '../../core/logger/logger';

class ZabbixService {
  private static token: string | null = null;

  private static async login() {
    if (this.token) return this.token;
    if (!env.ZABBIX_URL || !env.ZABBIX_USER || !env.ZABBIX_PASS) {
      throw new Error('Zabbix credentials missing');
    }

    try {
      const response = await axios.post(env.ZABBIX_URL, {
        jsonrpc: '2.0',
        method: 'user.login',
        params: {
          user: env.ZABBIX_USER,
          password: env.ZABBIX_PASS,
        },
        id: 1,
        auth: null,
      });

      if (response.data.error) {
        throw new Error(`Zabbix Login Error: ${response.data.error.data}`);
      }

      this.token = response.data.result;
      return this.token;
    } catch (error) {
      logger.error({ error }, 'Zabbix Login Failed');
      throw error;
    }
  }

  static async sendMetric(host: string, key: string, value: any) {
    try {
      
      logger.info({ host, key, value }, 'Zabbix Trapper (Simulation)');
      return true;
    } catch (error) {
      logger.error({ error, host, key }, 'Zabbix Error [sendMetric]');
      throw error;
    }
  }

  static async getTraffic(hostId: string) {
    try {
      const auth = await this.login();
      const response = await axios.post(env.ZABBIX_URL!, {
        jsonrpc: '2.0',
        method: 'item.get',
        params: {
          output: ['lastvalue', 'key_'],
          hostids: hostId,
          search: {
            key_: 'net.if.in'
          }
        },
        id: 2,
        auth,
      });

      const items = response.data.result;
      const rx = items.find((i: any) => i.key_.includes('in'))?.lastvalue || 0;
      const tx = items.find((i: any) => i.key_.includes('out'))?.lastvalue || 0;

      return {
        rx: parseFloat(rx) / 1024 / 1024, 
        tx: parseFloat(tx) / 1024 / 1024
      };
    } catch (error) {
      logger.error({ error, hostId }, 'Zabbix Error [getTraffic]');
      return { rx: 0, tx: 0 };
    }
  }

  static async getHistory(hostId: string) {
    try {
      const auth = await this.login();
      
      const itemsResponse = await axios.post(env.ZABBIX_URL!, {
        jsonrpc: '2.0',
        method: 'item.get',
        params: {
          output: ['itemid'],
          hostids: hostId,
          search: { key_: 'signal.rx' }
        },
        id: 3,
        auth
      });

      const itemId = itemsResponse.data.result[0]?.itemid;
      if (!itemId) return [];

      const historyResponse = await axios.post(env.ZABBIX_URL!, {
        jsonrpc: '2.0',
        method: 'history.get',
        params: {
          output: 'extend',
          history: 0, 
          itemids: itemId,
          sortfield: 'clock',
          sortorder: 'DESC',
          limit: 12
        },
        id: 4,
        auth
      });

      return historyResponse.data.result.map((h: any) => ({
        time: new Date(h.clock * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        value: parseFloat(h.value)
      })).reverse();
    } catch (error) {
      logger.error({ error, hostId }, 'Zabbix Error [getHistory]');
      return [];
    }
  }
}

export default ZabbixService;
