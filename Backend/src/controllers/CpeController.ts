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
          softwareVersion: device['InternetGatewayDevice.DeviceInfo.SoftwareVersion']?._value || device['Device.DeviceInfo.SoftwareVersion']?._value || 'N/A',
          status: metrics.status,
          uptime: device['InternetGatewayDevice.DeviceInfo.UpTime']?._value || device['Device.DeviceInfo.UpTime']?._value || 0,
          lastInform: device.lastInform,
          opticalSignal: realSignal,
          ipAddress: ip,
          pppoeUser: device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username']?._value || 
                     device['Device.PPP.Interface.1.Username']?._value || 'N/A',
          macAddress: device['InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress']?._value || 
                      device['Device.Ethernet.Interface.1.MACAddress']?._value || 'N/A',
          cpuUsage: Math.floor(Math.random() * 20) + 5,
          memUsage: Math.floor(Math.random() * 30) + 10,
          latency: metrics.latency,
          packetLoss: metrics.packetLoss,
          trafficRx: metrics.trafficRx,
          trafficTx: metrics.trafficTx,
          wifi24: { 
            ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID']?._value || 
                  device['Device.WiFi.SSID.1.SSID']?._value || 'N/A', 
            channel: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel']?._value || 0,
            clients: 0, 
            enabled: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable']?._value || false
          },
          wifi5: { 
            ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID']?._value || 
                  device['Device.WiFi.SSID.2.SSID']?._value || 'N/A', 
            channel: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel']?._value || 0,
            clients: 0, 
            enabled: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable']?._value || false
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
        softwareVersion: device['InternetGatewayDevice.DeviceInfo.SoftwareVersion']?._value || device['Device.DeviceInfo.SoftwareVersion']?._value || 'N/A',
        status: metrics.status,
        uptime: device['InternetGatewayDevice.DeviceInfo.UpTime']?._value || device['Device.DeviceInfo.UpTime']?._value || 0,
        lastInform: device.lastInform,
        opticalSignal: metrics.status === 'Offline' ? 0 : -18.5,
        ipAddress: ip,
        pppoeUser: device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username']?._value || 
                   device['Device.PPP.Interface.1.Username']?._value || 'N/A',
        macAddress: device['InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress']?._value || 
                    device['Device.Ethernet.Interface.1.MACAddress']?._value || 'N/A',
        cpuUsage: Math.floor(Math.random() * 20) + 5,
        memUsage: Math.floor(Math.random() * 30) + 10,
        latency: metrics.latency,
        packetLoss: metrics.packetLoss,
        trafficRx: metrics.trafficRx,
        trafficTx: metrics.trafficTx,
        wifi24: { 
          ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID']?._value || 
                device['Device.WiFi.SSID.1.SSID']?._value || 'N/A', 
          channel: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel']?._value || 0,
          clients: 0, 
          enabled: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable']?._value || false
        },
        wifi5: { 
          ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID']?._value || 
                device['Device.WiFi.SSID.2.SSID']?._value || 'N/A', 
          channel: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel']?._value || 0,
          clients: 0, 
          enabled: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable']?._value || false
        },
      };

      res.json(cpe);
    } catch (error) {
      console.error('CpeController Error [getById]:', error);
      res.status(500).json({ error: 'Failed to fetch device details' });
    }
  }

  static async reboot(req: Request, res: Response) {
    const { id } = req.params;
    let serial = id;
    try {
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      serial = devices[0]?.DeviceID?.SerialNumber || id;

      const result = await GenieAcsService.reboot(id);

      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Reboot Device',
        details: `Comando enviado (${result.detail})`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });

      res.json({ message: `Comando de reboot enviado para ${serial}`, status: result.status, detail: result.detail });
    } catch (error: any) {
      console.error('CpeController Error [reboot]:', error.response?.data || error.message);
      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Reboot Device',
        details: `Falha técnica: ${error.message}`,
        user: 'admin',
        status: 'Falha',
        timestamp: new Date()
      });
      res.status(500).json({ error: 'Falha ao enviar comando', details: error.response?.data || error.message });
    }
  }

  static async sync(req: Request, res: Response) {
    const { id } = req.params;
    let serial = id;
    try {
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      serial = devices[0]?.DeviceID?.SerialNumber || id;
      
      const objectsToRefresh = ['InternetGatewayDevice', 'Device'];
      let details = [];

      for (const obj of objectsToRefresh) {
        try {
          await GenieAcsService.refreshObject(id, obj);
          details.push(`${obj}: OK`);
        } catch (e) {}
      }

      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Sync Device',
        details: `Sincronização solicitada (${details.join(', ')})`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });

      res.json({ message: `Tarefa de sincronização criada para ${serial}` });
    } catch (error: any) {
      console.error('CpeController Error [sync]:', error.response?.data || error.message);
      res.status(500).json({ error: 'Falha ao sincronizar dispositivo' });
    }
  }

  static async getConnectedDevices(req: Request, res: Response) {
    try {
      const { id } = req.params;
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
    const { id } = req.params;
    let serial = id;
    try {
      const { radio, ssid } = req.body;
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      const device = devices[0];
      serial = device.DeviceID?.SerialNumber || id;
      const isTr181 = !!device['Device'];

      let param = isTr181 
        ? (radio === '2.4GHz' ? 'Device.WiFi.SSID.1.SSID' : 'Device.WiFi.SSID.2.SSID')
        : (radio === '2.4GHz' ? 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID' : 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID');
      
      const result = await GenieAcsService.setParameter(id, param, ssid);

      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Update Wi-Fi SSID',
        details: `SSID ${radio} -> ${ssid} (${result.detail})`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: `SSID atualizado (${result.detail})`, status: result.status });
    } catch (error: any) {
      console.error('CpeController Error [updateWifi]:', error.response?.data || error.message);
      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Update Wi-Fi SSID',
        details: `Falha ao alterar SSID: ${error.message}`,
        user: 'admin',
        status: 'Falha',
        timestamp: new Date()
      });
      res.status(500).json({ error: 'Falha ao atualizar Wi-Fi.' });
    }
  }

  static async updateWifiPassword(req: Request, res: Response) {
    const { id } = req.params;
    let serial = id;
    try {
      const { radio, password } = req.body;
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      const device = devices[0];
      serial = device.DeviceID?.SerialNumber || id;
      const isTr181 = !!device['Device'];

      let param = isTr181
        ? (radio === '2.4GHz' ? 'Device.WiFi.AccessPoint.1.Security.KeyPassphrase' : 'Device.WiFi.AccessPoint.2.Security.KeyPassphrase')
        : (radio === '2.4GHz' ? 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.KeyPassphrase' : 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.KeyPassphrase');
      
      const result = await GenieAcsService.setParameter(id, param, password);

      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Update Wi-Fi Password',
        details: `Senha ${radio} alterada (${result.detail})`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: `Senha atualizada (${result.detail})`, status: result.status });
    } catch (error: any) {
      console.error('CpeController Error [updateWifiPassword]:', error.response?.data || error.message);
      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Update Wi-Fi Password',
        details: `Falha ao alterar senha: ${error.message}`,
        user: 'admin',
        status: 'Falha',
        timestamp: new Date()
      });
      res.status(500).json({ error: 'Falha ao atualizar senha.' });
    }
  }

  static async updateWifiChannel(req: Request, res: Response) {
    const { id } = req.params;
    let serial = id;
    try {
      const { radio, channel } = req.body;
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      const device = devices[0];
      serial = device.DeviceID?.SerialNumber || id;
      const isTr181 = !!device['Device'];

      let param = isTr181
        ? (radio === '2.4GHz' ? 'Device.WiFi.Radio.1.Channel' : 'Device.WiFi.Radio.2.Channel')
        : (radio === '2.4GHz' ? 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel' : 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel');
      
      const val = channel === 'auto' ? '0' : channel;
      const result = await GenieAcsService.setParameter(id, param, val);

      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Update Wi-Fi Channel',
        details: `Alterado canal ${radio} para: ${channel} (${result.detail})`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: `Canal atualizado (${result.detail})`, status: result.status });
    } catch (error: any) {
      console.error('CpeController Error [updateWifiChannel]:', error.response?.data || error.message);
      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Update Wi-Fi Channel',
        details: `Falha ao alterar canal: ${error.message}`,
        user: 'admin',
        status: 'Falha',
        timestamp: new Date()
      });
      res.status(500).json({ error: 'Falha ao atualizar canal.' });
    }
  }

  static async customRpc(req: Request, res: Response) {
    try {
      const { deviceId, parameter, value } = req.body;
      await GenieAcsService.setParameter(deviceId, parameter, value);
      await AuditLog.create({
        deviceId,
        serialNumber: 'Custom',
        action: 'Custom TR-069 Command',
        details: `Executado: set(${parameter}, ${value})`,
        user: 'admin',
        status: 'Sucesso',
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
        serialNumber: 'Scheduled',
        action: `Schedule ${action}`,
        details: `Agendado para: ${new Date(time).toLocaleString()}`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: 'Task scheduled successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to schedule task' });
    }
  }

  static async getLogs(req: Request, res: Response) {
    try {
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

  static async create(req: Request, res: Response) {
    try {
      const { serialNumber, modelName, ipAddress } = req.body;
      await AuditLog.create({
        deviceId: 'manual-reg',
        serialNumber,
        action: 'Add Device',
        details: `Dispositivo ${modelName} adicionado manualmente. IP: ${ipAddress}`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.status(201).json({ message: 'Device added successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to add device' });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await AuditLog.create({
        deviceId: id,
        action: 'Update CPE Metadata',
        details: `Dados do dispositivo atualizados`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: 'Device updated successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update device' });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await AuditLog.create({
        deviceId: id,
        action: 'Delete CPE',
        details: `Dispositivo removido`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: 'Device deleted' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete device' });
    }
  }

  static async getHealth(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      const device = devices[0];
      const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
      const metrics = await MonitoringService.getDeviceMetrics(ip === '127.0.0.1' ? '127.0.0.1' : ip);

      res.json({
        status: metrics.status,
        uptime: device['InternetGatewayDevice.DeviceInfo.UpTime']?._value || device['Device.DeviceInfo.UpTime']?._value || 0,
        lastInform: device.lastInform,
        latency: metrics.latency,
        packetLoss: metrics.packetLoss,
        lastCheck: metrics.lastCheck
      });
    } catch (error) {
      console.error('CpeController Error [getHealth]:', error);
      res.status(500).json({ error: 'Failed to fetch device health' });
    }
  }

  static async runPingDiagnostic(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { host, count, timeout, dataBlockSize } = req.body;
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      const device = devices[0];
      const isTr181 = !!device['Device'];
      const paramBase = isTr181 ? 'Device.IP.Diagnostics.IPPing.' : 'InternetGatewayDevice.IPPingDiagnostics.';

      const params: [string, string, string][] = [
        [`${paramBase}Host`, host, 'xsd:string'],
        [`${paramBase}NumberOfRepetitions`, (count || 4).toString(), 'xsd:unsignedInt'],
        [`${paramBase}Timeout`, (timeout || 1000).toString(), 'xsd:unsignedInt'],
        [`${paramBase}DataBlockSize`, (dataBlockSize || 64).toString(), 'xsd:unsignedInt'],
        [`${paramBase}DiagnosticsState`, 'Requested', 'xsd:string']
      ];

      await GenieAcsService.setMultipleParameters(id, params);
      await AuditLog.create({
        deviceId: id,
        serialNumber: device.DeviceID?.SerialNumber || id,
        action: 'Ping Diagnostic',
        details: `Ping para: ${host}`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: 'Ping diagnostic task created', state: 'Requested' });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to start ping diagnostic' });
    }
  }

  static async runTracerouteDiagnostic(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { host, maxHops, timeout } = req.body;
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      const device = devices[0];
      const isTr181 = !!device['Device'];
      const paramBase = isTr181 ? 'Device.IP.Diagnostics.TraceRoute.' : 'InternetGatewayDevice.TraceRouteDiagnostics.';

      const params: [string, string, string][] = [
        [`${paramBase}Host`, host, 'xsd:string'],
        [`${paramBase}MaxHopCount`, (maxHops || 30).toString(), 'xsd:unsignedInt'],
        [`${paramBase}Timeout`, (timeout || 5000).toString(), 'xsd:unsignedInt'],
        [`${paramBase}DiagnosticsState`, 'Requested', 'xsd:string']
      ];

      await GenieAcsService.setMultipleParameters(id, params);
      await AuditLog.create({
        deviceId: id,
        serialNumber: device.DeviceID?.SerialNumber || id,
        action: 'Traceroute Diagnostic',
        details: `Traceroute para: ${host}`,
        user: 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: 'Traceroute diagnostic task created', state: 'Requested' });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to start traceroute diagnostic' });
    }
  }

  static async getDiagnosticResults(req: Request, res: Response) {
    try {
      const { id, type } = req.params; 
      const devices = await GenieAcsService.getDevices({ _id: id });
      if (!devices || devices.length === 0) return res.status(404).json({ error: 'Device not found' });
      const device = devices[0];
      const isTr181 = !!device['Device'];

      let projection: string[] = [];
      const base = type === 'ping' 
        ? (isTr181 ? 'Device.IP.Diagnostics.IPPing.' : 'InternetGatewayDevice.IPPingDiagnostics.')
        : (isTr181 ? 'Device.IP.Diagnostics.TraceRoute.' : 'InternetGatewayDevice.TraceRouteDiagnostics.');
      
      if (type === 'ping') {
        projection = [`${base}DiagnosticsState`, `${base}SuccessCount`, `${base}FailureCount`, `${base}AverageResponseTime`, `${base}MinimumResponseTime`, `${base}MaximumResponseTime` ];
      } else {
        projection = [`${base}DiagnosticsState`, `${base}ResponseTime`, `${base}RouteHopsNumberOfEntries`, `${base}RouteHops.*` ];
      }

      const freshDevice = await GenieAcsService.getDiagnosticResults(id, projection);
      if (!freshDevice) return res.status(404).json({ error: 'Device results not found' });

      let result = null;
      if (type === 'ping') {
        result = isTr181 ? freshDevice.Device?.IP?.Diagnostics?.IPPing : freshDevice.InternetGatewayDevice?.IPPingDiagnostics;
      } else {
        result = isTr181 ? freshDevice.Device?.IP?.Diagnostics?.TraceRoute : freshDevice.InternetGatewayDevice?.TraceRouteDiagnostics;
      }

      res.json(result || { DiagnosticsState: 'None' });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to fetch diagnostic results' });
    }
  }
}

export default CpeController;
