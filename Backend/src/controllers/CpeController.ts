import { Request, Response } from 'express';
import { Pool } from 'pg';
import GenieAcsService from '../services/GenieAcsService.js';
import MonitoringService from '../services/MonitoringService.js';
import AuditLog from '../models/AuditLog.js';
import type { ICpe } from '../types/cpe.types.js';

const pool = new Pool({
  connectionString: process.env.TIMESCALE_URL || 'postgresql://postgres:postgres@127.0.0.1:5433/tr069_metrics'
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

class CpeController {
  static async getAll(req: Request, res: Response) {
    try {
      const devices = await GenieAcsService.getDevices();
      
      const cpes = await Promise.all(devices.map(async (device: any) => {
        const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
        
        const metrics = await MonitoringService.getDeviceMetrics(ip === '127.0.0.1' ? '127.0.0.1' : ip);
        
        let realSignal = -18.5;
        try {
          const signalResult = await pool.query(
            'SELECT rx_signal_dbm FROM device_metrics WHERE serial_number = $1 ORDER BY time DESC LIMIT 1',
            [device.DeviceID?.SerialNumber]
          );
          realSignal = signalResult.rows[0]?.rx_signal_dbm || -18.5;
        } catch (dbError) {
          console.error(`DB Error for device ${device.DeviceID?.SerialNumber}:`, dbError instanceof Error ? dbError.message : dbError);
        }
        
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

  static async getConnectedDevices(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      if (typeof id !== 'string') {
        return res.status(400).json({ error: 'Invalid device ID' });
      }

      const device = await GenieAcsService.getConnectedDevices(id);

      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }

      const connectedDevices: any[] = [];

      
      const hostsPath = device['Device.Hosts.Host'] || device['InternetGatewayDevice.LANDevice.1.Hosts.Host'];
      if (hostsPath) {
        Object.keys(hostsPath).forEach(key => {
          if (!isNaN(Number(key))) {
            const host = hostsPath[key];
            connectedDevices.push({
              id: `${id}-host-${key}`,
              name: host.HostName?._value || host.Alias?._value || null,
              ipAddress: host.IPAddress?._value || null,
              macAddress: host.MACAddress?._value || null,
              connectionType: host.InterfaceType?._value?.toLowerCase().includes('wifi') ? 'wifi' : 'ethernet',
              band: null,
              vendor: null,
              lastSeen: host.LastLeaseTime?._value || null,
              status: host.Active?._value ? 'online' : 'offline'
            });
          }
        });
      }

      res.json(connectedDevices);
    } catch (error) {
      console.error('CpeController Error [getConnectedDevices]:', error);
      res.status(500).json({ error: 'Failed to fetch connected devices' });
    }
  }

  static async getPorts(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (typeof id !== 'string') {
        return res.status(400).json({ error: 'Invalid device ID' });
      }

      const device = await GenieAcsService.getDevicePorts(id);

      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }

      const ports: any[] = [];

      
      const lanPorts = device['InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig'];
      if (lanPorts) {
        Object.keys(lanPorts).forEach(key => {
          if (!isNaN(Number(key))) {
            const port = lanPorts[key];
            ports.push({
              id: `lan-${key}`,
              name: `LAN ${key}`,
              type: 'LAN',
              status: port.Status?._value === 'Up' ? 'online' : 'offline',
              speed: port.MaxBitRate?._value || '1000',
              duplex: 'Full',
              macAddress: port.MACAddress?._value || null,
              stats: {
                rxBytes: port.Stats?.BytesReceived?._value || 0,
                txBytes: port.Stats?.BytesSent?._value || 0,
                errors: (port.Stats?.ErrorsReceived?._value || 0) + (port.Stats?.ErrorsSent?._value || 0),
                drops: (port.Stats?.DiscardPacketsReceived?._value || 0) + (port.Stats?.DiscardPacketsSent?._value || 0)
              }
            });
          }
        });
      }

      res.json(ports);
    } catch (error) {
      console.error('CpeController Error [getPorts]:', error);
      res.status(500).json({ error: 'Failed to fetch device ports' });
    }
  }

  static async updateWifi(req: Request, res: Response) {
    try {
      const { deviceId, radio, ssid } = req.body;
      const param = radio === '2.4GHz' 
        ? 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID'
        : 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID';
      
      await GenieAcsService.setParameter(deviceId, param, ssid);
      await AuditLog.create({
        deviceId,
        action: 'Update Wi-Fi SSID',
        details: `Alterado SSID da rádio ${radio} para: ${ssid}`,
        user: 'admin',
        timestamp: new Date()
      });
      res.json({ message: 'Wi-Fi update task created' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update Wi-Fi' });
    }
  }

  static async updateWifiPassword(req: Request, res: Response) {
    try {
      const { deviceId, radio, password } = req.body;
      const param = radio === '2.4GHz' 
        ? 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.KeyPassphrase'
        : 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.KeyPassphrase';
      
      await GenieAcsService.setParameter(deviceId, param, password);
      await AuditLog.create({
        deviceId,
        action: 'Update Wi-Fi Password',
        details: `Alterada senha da rádio ${radio}`,
        user: 'admin',
        timestamp: new Date()
      });
      res.json({ message: 'Password update task created' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update password' });
    }
  }

  static async updateWifiChannel(req: Request, res: Response) {
    try {
      const { deviceId, radio, channel } = req.body;
      const param = radio === '2.4GHz' 
        ? 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel'
        : 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel';
      
      await GenieAcsService.setParameter(deviceId, param, channel === 'auto' ? '0' : channel);
      await AuditLog.create({
        deviceId,
        action: 'Update Wi-Fi Channel',
        details: `Alterado canal da rádio ${radio} para: ${channel}`,
        user: 'admin',
        timestamp: new Date()
      });
      res.json({ message: 'Channel update task created' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update channel' });
    }
  }

  static async customRpc(req: Request, res: Response) {
    try {
      const { deviceId, parameter, value } = req.body;
      await GenieAcsService.setParameter(deviceId, parameter, value);
      await AuditLog.create({
        deviceId,
        action: 'Custom TR-069 Command',
        details: `Executado: set(${parameter}, ${value})`,
        user: 'admin',
        timestamp: new Date()
      });
      res.json({ message: 'Custom RPC task created' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to execute custom RPC' });
    }
  }

  static async scheduleTask(req: Request, res: Response) {
    try {
      const { deviceId, action, time } = req.body;
      
      await AuditLog.create({
        deviceId,
        action: `Schedule ${action}`,
        details: `Agendado para: ${new Date(time).toLocaleString()}`,
        user: 'admin',
        timestamp: new Date()
      });
      res.json({ message: 'Task scheduled successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to schedule task' });
    }
  }

  static async getLogs(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      if (typeof id !== 'string') {
        return res.status(400).json({ error: 'Invalid device ID' });
      }
      
      const logs = [
        { level: 'INFO', message: 'TR-069 Session established', timestamp: new Date().toISOString() },
        { level: 'DEBUG', message: 'Sending GetParameterValues: Device.DeviceInfo.', timestamp: new Date().toISOString() },
        { level: 'INFO', message: 'CWMP Inform received (2 PERIODIC)', timestamp: new Date().toISOString() },
        { level: 'WARN', message: 'WLAN interface reloaded due to channel change', timestamp: new Date().toISOString() }
      ];
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch device logs' });
    }
  }
}

export default CpeController;
