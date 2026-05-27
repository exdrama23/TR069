import { Request, Response } from 'express';
import { Pool } from 'pg';
import axios from 'axios';
import { env } from '../config/env';

const pool = new Pool({
  connectionString: process.env.TIMESCALE_URL || 'postgresql://postgres:postgres@localhost:5432/tr069_metrics'
});

class MonitoringController {
  // ... métodos existentes

  static async getIntegrationsHealth(req: Request, res: Response) {
    const checkStatus = async (url: string) => {
      try {
        await axios.get(url, { timeout: 3000 });
        return 'Conectado';
      } catch {
        return 'Desconectado';
      }
    };

    try {
      const [genie, ixc, zabbix] = await Promise.all([
        checkStatus(env.GENIEACS_URL),
        checkStatus(env.IXC_URL),
        env.ZABBIX_URL ? checkStatus(env.ZABBIX_URL) : Promise.resolve('N/A')
      ]);

      res.json([
        { name: 'GenieACS', status: genie },
        { name: 'IXC Soft', status: ixc },
        { name: 'Zabbix', status: zabbix }
      ]);
    } catch (error) {
      res.status(500).json({ error: 'Failed to check integrations health' });
    }
  }

  static async getHistory(req: Request, res: Response) {
    try {
      const { serialNumber } = req.params;
      const { interval = '1 hour' } = req.query;

      const result = await pool.query(
        `SELECT 
            time_bucket($2, time) AS bucket,
            AVG(latency_ms) as latency,
            AVG(packet_loss_pct) as packet_loss,
            AVG(rx_signal_dbm) as rx_signal
         FROM device_metrics
         WHERE serial_number = $1
         AND time > NOW() - INTERVAL '24 hours'
         GROUP BY bucket
         ORDER BY bucket ASC`,
        [serialNumber, interval]
      );

      res.json(result.rows);
    } catch (error) {
      console.error('MonitoringController [getHistory]:', error);
      res.status(500).json({ error: 'Failed to fetch metrics history' });
    }
  }

  
  static async getActiveAlerts(req: Request, res: Response) {
    try {
      const result = await pool.query(
        `SELECT * FROM alerts WHERE resolved = FALSE ORDER BY time DESC LIMIT 50`
      );
      res.json(result.rows);
    } catch (error) {
      console.error('MonitoringController [getActiveAlerts]:', error);
      res.status(500).json({ error: 'Failed to fetch active alerts' });
    }
  }

  
  static async getSummary(req: Request, res: Response) {
    try {
      const result = await pool.query(`
        SELECT 
          COUNT(*) as total_devices,
          COUNT(*) FILTER (WHERE status = 'Online') as online_count,
          COUNT(*) FILTER (WHERE status = 'Warning') as warning_count,
          COUNT(*) FILTER (WHERE status = 'Offline') as offline_count
        FROM (
          SELECT DISTINCT ON (serial_number) status 
          FROM device_metrics 
          ORDER BY serial_number, time DESC
        ) sub
      `);
      res.json(result.rows[0]);
    } catch (error) {
      console.error('MonitoringController [getSummary]:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard summary' });
    }
  }
}

export default MonitoringController;
