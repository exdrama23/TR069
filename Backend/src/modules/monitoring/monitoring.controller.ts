import { Request, Response } from 'express';
import axios from 'axios';
import { env } from '../../core/config/env';
import { metricsPool as pool } from '../../core/config/pg';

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
    } catch {
      res.status(500).json({ error: 'Failed to check integrations health' });
    }
  }

  static async getHistory(req: Request, res: Response) {
    try {
      const { serialNumber } = req.params;
      const { interval = '1 hour', range } = req.query;

      if (!serialNumber) {
        return res.status(400).json({ error: 'Número de série é obrigatório' });
      }

      const validInterval = typeof interval === 'string' && /^\d+\s+(hour|hours|day|days)$/.test(interval)
        ? interval : '1 hour';
      const validRange = typeof range === 'string' && /^\d+\s+(hour|hours|day|days)$/.test(range)
        ? range : '24 hours';
      const rangeClause = `INTERVAL '${validRange.replace(/'/g, '')}'`;

      const querySimulated = `SELECT 
          time_bucket($2, time) AS bucket,
          AVG(latency_ms) as latency,
          AVG(packet_loss_pct) as packet_loss,
          AVG(rx_signal_dbm) as rx_signal,
          BOOL_OR(simulated) as has_simulated
       FROM device_metrics
       WHERE serial_number = $1
       AND time > NOW() - ${rangeClause}
       GROUP BY bucket
       ORDER BY bucket ASC`;

      const queryBase = `SELECT 
          time_bucket($2, time) AS bucket,
          AVG(latency_ms) as latency,
          AVG(packet_loss_pct) as packet_loss,
          AVG(rx_signal_dbm) as rx_signal
       FROM device_metrics
       WHERE serial_number = $1
       AND time > NOW() - ${rangeClause}
       GROUP BY bucket
       ORDER BY bucket ASC`;

      let result;
      try {
        result = await pool.query(querySimulated, [serialNumber, validInterval]);
      } catch (err: any) {
        if (err.code === '42703') {
          result = await pool.query(queryBase, [serialNumber, validInterval]);
        } else {
          throw err;
        }
      }

      const rows = result.rows.map((row: any) => ({ ...row, has_simulated: row.has_simulated ?? false }));
      res.json(rows);
    } catch {
      console.error('MonitoringController [getHistory]:', error);
      if (env.NODE_ENV === 'development') {
        const mockData = [];
        const now = new Date();
        for (let i = 24; i > 0; i--) {
          mockData.push({
            bucket: new Date(now.getTime() - i * 3600000).toISOString(),
            latency: Math.random() * 40 + 10,
            packet_loss: Math.random() * 3,
            rx_signal: -(Math.random() * 8 + 14),
            has_simulated: i > 20,
          });
        }
        return res.json(mockData);
      }
      res.status(500).json({ error: 'Falha ao buscar histórico de métricas' });
    }
  }

  
  static async getActiveAlerts(req: Request, res: Response) {
    try {
      const result = await pool.query(
        `SELECT * FROM alerts WHERE resolved = FALSE ORDER BY time DESC LIMIT 50`
      );
      res.json(result.rows);
    } catch {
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
    } catch {
      console.error('MonitoringController [getSummary]:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard summary' });
    }
  }
}

export default MonitoringController;
