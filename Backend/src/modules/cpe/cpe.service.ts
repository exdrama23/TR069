import { Request, Response } from 'express';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import MonitoringService from '../../modules/monitoring/monitoring.service';
import AuditLog from '../../shared/models/AuditLog';
import Cpe from '../../shared/models/Cpe';
import { ICpe } from '../../shared/types/cpe.types';
import { qs } from '../../core/utils/query';
import { metricsPool as pool } from '../../core/config/pg';

export class DeviceService {
  static async list(req: Request, res: Response) {
    const {
      serialNumber: snFilter,
      model,
      firmware,
      status: statusFilter,
      ipAddress: ipFilter,
      pppoeUser: pppoeFilter,
      wanMac: macFilter,
      productClass,
      hardwareVersion,
    } = req.query as Record<string, string | undefined>;

    const pendingDevices = await Cpe.find({ status: 'Pending' });
    const pendingCpes = pendingDevices.map(doc => ({
      id: doc._id?.toString(),
      serialNumber: doc.serialNumber,
      modelName: doc.modelName,
      productClass: doc.modelName,
      hardwareVersion: 'N/A',
      softwareVersion: 'N/A',
      status: 'Pending' as const,
      uptime: 0,
      lastInform: doc.createdAt?.toISOString() || new Date().toISOString(),
      opticalSignal: 0,
      ipAddress: doc.ipAddress || 'N/A',
      pppoeUser: doc.pppoeUser || 'N/A',
      macAddress: 'N/A',
      cpuUsage: 0,
      memUsage: 0,
      latency: 0,
      packetLoss: 0,
      trafficRx: 0,
      trafficTx: 0,
      wifi24: { ssid: 'N/A', channel: 0, clients: 0, enabled: false },
      wifi5: { ssid: 'N/A', channel: 0, clients: 0, enabled: false },
    }));

    const query: any = {};
    if (productClass) query['DeviceID.ProductClass'] = productClass;
    if (model) query['DeviceID.ProductClass'] = model;
    if (snFilter) query['DeviceID.SerialNumber'] = { $regex: snFilter, $options: 'i' };
    if (firmware) {
      query.$or = [
        { 'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { $regex: firmware, $options: 'i' } },
        { 'Device.DeviceInfo.SoftwareVersion': { $regex: firmware, $options: 'i' } },
      ];
    }

    const devices = await GenieAcsService.getDevices(query);

    const genieacsCpes = await Promise.all(devices.map(async (device: any) => {
      const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
      const hwVersion = device['InternetGatewayDevice.DeviceInfo.HardwareVersion']?._value || device['Device.DeviceInfo.HardwareVersion']?._value || 'V1.0';

      if (hardwareVersion && hwVersion !== hardwareVersion) return null;

      const metrics = await MonitoringService.getDeviceMetrics(ip === '127.0.0.1' ? '127.0.0.1' : ip);

      let realSignal = 0;
      let realCpu = 0;
      let realMem = 0;

      try {
        const opticalSignal = await GenieAcsService.getOpticalSignal(device._id);
        if (opticalSignal != null) realSignal = opticalSignal;
      } catch {
        // GenieACS indisponível, fallback para DB
      }

      if (realSignal === 0) {
        try {
          const metricResult = await pool.query(
            'SELECT rx_signal_dbm, cpu_usage_pct, mem_usage_pct FROM device_metrics WHERE serial_number = $1 ORDER BY time DESC LIMIT 1',
            [device.DeviceID?.SerialNumber]
          );
          if (metricResult.rows[0]) {
            realSignal = metricResult.rows[0].rx_signal_dbm ?? 0;
            realCpu = metricResult.rows[0].cpu_usage_pct ?? 0;
            realMem = metricResult.rows[0].mem_usage_pct ?? 0;
          }
        } catch (dbError) {
          console.error(`DB Error for device ${device.DeviceID?.SerialNumber}:`, dbError instanceof Error ? dbError.message : dbError);
        }
      }

      const cpe = {
        id: device._id,
        serialNumber: device.DeviceID?.SerialNumber || 'N/A',
        modelName: device.DeviceID?.ProductClass || 'F670L',
        productClass: device.DeviceID?.ProductClass || 'F670L',
        hardwareVersion: hwVersion,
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
        cpuUsage: realCpu,
        memUsage: realMem,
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

      if (statusFilter && cpe.status !== statusFilter) return null;
      if (ipFilter && !cpe.ipAddress.toLowerCase().includes(ipFilter.toLowerCase())) return null;
      if (pppoeFilter && !cpe.pppoeUser.toLowerCase().includes(pppoeFilter.toLowerCase())) return null;
      if (macFilter && !cpe.macAddress.toLowerCase().includes(macFilter.toLowerCase())) return null;

      return cpe;
    }));

    const allCpes = [
      ...pendingCpes,
      ...genieacsCpes.filter(c => c !== null)
    ];

    res.json(allCpes);
  }

  static async getById(req: Request, res: Response) {
    const id = qs(req.params.id);
    if (!id) return res.status(400).json({ error: 'Device ID is required' });
    const devices = await GenieAcsService.getDevices({ _id: id });

    if (!devices || devices.length === 0) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const device = devices[0];
    const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';

    const metrics = await MonitoringService.getDeviceMetrics(ip === '127.0.0.1' ? '127.0.0.1' : ip);

    let opticalSignal = 0;
    let realCpu = 0;
    let realMem = 0;

    try {
      const genieacsSignal = await GenieAcsService.getOpticalSignal(device._id);
      if (genieacsSignal != null) opticalSignal = genieacsSignal;
    } catch {
      // GenieACS indisponível, fallback para DB
    }

    if (opticalSignal === 0) {
      try {
        const metricResult = await pool.query(
          'SELECT rx_signal_dbm, cpu_usage_pct, mem_usage_pct FROM device_metrics WHERE serial_number = $1 ORDER BY time DESC LIMIT 1',
          [device.DeviceID?.SerialNumber]
        );
        if (metricResult.rows[0]) {
          opticalSignal = metricResult.rows[0].rx_signal_dbm ?? 0;
          realCpu = metricResult.rows[0].cpu_usage_pct ?? 0;
          realMem = metricResult.rows[0].mem_usage_pct ?? 0;
        }
      } catch (dbError) {
        console.error(`DB Error for device ${device.DeviceID?.SerialNumber}:`, dbError instanceof Error ? dbError.message : dbError);
      }
    }

    const cpe: ICpe = {
      id: device._id,
      serialNumber: device.DeviceID?.SerialNumber || 'N/A',
      modelName: device.DeviceID?.ProductClass || 'F670L',
      softwareVersion: device['InternetGatewayDevice.DeviceInfo.SoftwareVersion']?._value || device['Device.DeviceInfo.SoftwareVersion']?._value || 'N/A',
      status: metrics.status,
      uptime: device['InternetGatewayDevice.DeviceInfo.UpTime']?._value || device['Device.DeviceInfo.UpTime']?._value || 0,
      lastInform: device.lastInform,
      opticalSignal,
      ipAddress: ip,
      pppoeUser: device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username']?._value ||
                 device['Device.PPP.Interface.1.Username']?._value || 'N/A',
      macAddress: device['InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress']?._value ||
                  device['Device.Ethernet.Interface.1.MACAddress']?._value || 'N/A',
      cpuUsage: realCpu,
      memUsage: realMem,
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
  }

  static async create(req: Request, res: Response) {
    const { serialNumber, modelName, ipAddress, pppoeUser } = req.body;

    if (!serialNumber || !modelName) {
      return res.status(400).json({ error: 'serialNumber e modelName são obrigatórios' });
    }

    const newDevice = await GenieAcsService.registerDevice({
      serialNumber,
      modelName,
      ipAddress,
      pppoeUser
    });

    await AuditLog.create({
      deviceId: newDevice._id?.toString() || serialNumber,
      serialNumber: newDevice.serialNumber,
      action: 'Add Device',
      details: `Dispositivo ${modelName} adicionado manualmente. IP: ${ipAddress || 'N/A'} | Status: ${newDevice.status}`,
      user: (req as any).user?.email || 'unknown',
      status: 'Sucesso',
      timestamp: new Date()
    });

    res.status(201).json({
      id: newDevice._id?.toString() || serialNumber,
      serialNumber: newDevice.serialNumber,
      modelName: newDevice.modelName,
      ipAddress: newDevice.ipAddress,
      pppoeUser: newDevice.pppoeUser,
      status: newDevice.status,
      genieAcsId: newDevice.genieAcsId || null,
      createdAt: newDevice.createdAt
    });
  }

  static async update(req: Request, res: Response) {
    const id = qs(req.params.id);
    if (!id) return res.status(400).json({ error: 'Device ID is required' });
    const updates = req.body;

    const updated = await Cpe.findOneAndUpdate(
      { $or: [{ _id: id }, { serialNumber: id }, { genieAcsId: id }] },
      { $set: updates },
      { new: true }
    );

    await AuditLog.create({
      deviceId: id,
      serialNumber: 'N/A',
      action: 'Update CPE Metadata',
      details: `Dados do dispositivo atualizados${updated ? '' : ' (MongoDB: não encontrado)'}`,
      user: (req as any).user?.email || 'unknown',
      status: 'Sucesso',
      timestamp: new Date()
    });
    res.json({ message: 'Device updated successfully', mongoUpdated: !!updated });
  }

  static async delete(req: Request, res: Response) {
    const id = qs(req.params.id);
    if (!id) return res.status(400).json({ error: 'Device ID is required' });

    await GenieAcsService.deleteDevice(id);

    const mongoResult = await Cpe.findOneAndDelete({
      $or: [{ _id: id }, { serialNumber: id }, { genieAcsId: id }]
    });

    await AuditLog.create({
      deviceId: id,
      serialNumber: mongoResult?.serialNumber || 'N/A',
      action: 'Delete CPE',
      details: `Dispositivo removido do GenieACS${mongoResult ? ' e do MongoDB' : ''}`,
      user: (req as any).user?.email || 'admin',
      status: 'Sucesso',
      timestamp: new Date()
    });
    res.json({ message: 'Device deleted', mongoDeleted: !!mongoResult });
  }

  static async getHealth(req: Request, res: Response) {
    const id = qs(req.params.id);
    if (!id) return res.status(400).json({ error: 'Device ID is required' });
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
  }
}
