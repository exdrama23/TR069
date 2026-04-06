import { Request, Response } from 'express';
import { Pool } from 'pg';
import GenieAcsService from '../services/GenieAcsService.js';
import MonitoringService from '../services/MonitoringService.js';
import AuditLog from '../models/AuditLog.js';
import type { ICpe } from '../types/cpe.types.js';

const pool = new Pool({
  connectionString: process.env.TIMESCALE_URL || 'postgresql://postgres:postgres@127.0.0.1:5433/tr069_metrics'
});

class CpeController {
  static async getAll(req: Request, res: Response) {
    try {
      const devices = await GenieAcsService.getDevices();
      
      const cpes = await Promise.all(devices.map(async (device: any) => {
        const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
        
        
        const metrics = await MonitoringService.getDeviceMetrics(ip === '127.0.0.1' ? '127.0.0.1' : ip);
        
        
        const signalResult = await pool.query(
          'SELECT rx_signal_dbm FROM device_metrics WHERE serial_number = $1 ORDER BY time DESC LIMIT 1',
          [device.DeviceID?.SerialNumber]
        );
        const realSignal = signalResult.rows[0]?.rx_signal_dbm || -18.5;
        
        return {
          id: device._id,
          serialNumber: device.DeviceID?.SerialNumber || 'N/A',
          modelName: device.DeviceID?.ProductClass || 'F670L',
          softwareVersion: 'V2.0.10',
          status: metrics.status,
          uptime: 1000,
          lastInform: device.lastInform,
          opticalSignal: realSignal,
          ipAddress: ip,
          pppoeUser: device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username']?._value || 'cliente@teste',
          macAddress: '00:11:22:33:44:55',
          cpuUsage: Math.floor(Math.random() * 20) + 5,
          memUsage: Math.floor(Math.random() * 30) + 10,
          latency: metrics.latency,
          packetLoss: metrics.packetLoss,
          trafficRx: metrics.trafficRx,
          trafficTx: metrics.trafficTx,
          wifi24: { 
            ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID']?._value || 'Teste_2G', 
            channel: 6, clients: 2, enabled: true 
          },
          wifi5: { 
            ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID']?._value || 'Teste_5G', 
            channel: 36, clients: 1, enabled: true 
          },
        };
      }));

      res.json(cpes);
    } catch (error) {
      console.error('CpeController Error [getAll]:', error);
      res.status(500).json({ error: 'Failed to fetch devices from GenieACS' });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const devices = await GenieAcsService.getDevices({ _id: id });
      
      if (!devices || devices.length === 0) {
        return res.status(404).json({ error: 'Device not found' });
      }

      const device = devices[0];
      const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
      
      
      const metrics = await MonitoringService.getDeviceMetrics(ip === '127.0.0.1' ? '127.0.0.1' : ip);

      const cpe: ICpe = {
        id: device._id,
        serialNumber: device.DeviceID?.SerialNumber || 'N/A',
        modelName: device.DeviceID?.ProductClass || 'F670L',
        softwareVersion: 'V2.0.10',
        status: metrics.status,
        uptime: 1000,
        lastInform: device.lastInform,
        opticalSignal: -18.5,
        ipAddress: ip,
        pppoeUser: device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username']?._value || 'cliente@teste',
        macAddress: '00:11:22:33:44:55',
        cpuUsage: Math.floor(Math.random() * 20) + 5,
        memUsage: Math.floor(Math.random() * 30) + 10,
        latency: metrics.latency,
        packetLoss: metrics.packetLoss,
        trafficRx: metrics.trafficRx,
        trafficTx: metrics.trafficTx,
        wifi24: { 
          ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID']?._value || 'Teste_2G', 
          channel: 6, clients: 2, enabled: true 
        },
        wifi5: { 
          ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID']?._value || 'Teste_5G', 
          channel: 36, clients: 1, enabled: true 
        },
      };

      res.json(cpe);
    } catch (error) {
      console.error('CpeController Error [getById]:', error);
      res.status(500).json({ error: 'Failed to fetch device details' });
    }
  }

  static async reboot(req: Request, res: Response) {
    try {
      const { id } = req.body; 
      
      
      let genieId = id;
      let serial = id;

      if (!id.startsWith('device-')) {
        const devices = await GenieAcsService.getDevices({ 'DeviceID.SerialNumber': id });
        if (devices && devices.length > 0) {
          genieId = devices[0]._id;
          serial = id;
        }
      } else {
        const devices = await GenieAcsService.getDevices({ _id: id });
        serial = devices[0]?.DeviceID?.SerialNumber || id;
      }

      
      await GenieAcsService.reboot(genieId);

      
      await AuditLog.create({
        deviceId: genieId,
        serialNumber: serial,
        action: 'Reboot Device',
        details: `Reboot remoto solicitado via Painel por admin`,
        user: 'admin',
        timestamp: new Date()
      });

      res.json({ message: `Reboot task created for device ${serial}` });
    } catch (error) {
      console.error('CpeController Error [reboot]:', error);
      res.status(500).json({ error: 'Failed to create reboot task' });
    }
  }
}

export default CpeController;
