import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import MonitoringService from '../monitoring/monitoring.service';
import AuditLog from '../audit/audit.model';
import logger from '../../core/logger/logger';
import { CpeEntity } from './entities/cpe.entity';
import { fromDocument, fromGenieAcsDevice } from './mappers/cpe.mapper';
import { NotFoundError, ValidationError } from '../../core/utils/errorClasses';
import { metricsPool as pool } from '../../infra/database/pg';
import { CpeRepository } from './cpe.repository';

export interface ListCpesParams {
  serialNumber?: string;
  model?: string;
  firmware?: string;
  status?: string;
  ipAddress?: string;
  pppoeUser?: string;
  wanMac?: string;
  productClass?: string;
  hardwareVersion?: string;
}

/**
 * Helper para buscar metricas de multiplos dispositivos em lote
 * Reduz N+1 queries para 1 batch query
 */
async function getMetricsBatch(serialNumbers: string[]): Promise<Map<string, { rx_signal_dbm: number; cpu_usage_pct: number; mem_usage_pct: number }>> {
  if (serialNumbers.length === 0) return new Map();
  
  try {
    const result = await pool.query(
      `SELECT DISTINCT ON (serial_number) 
        serial_number, rx_signal_dbm, cpu_usage_pct, mem_usage_pct
       FROM device_metrics 
       WHERE serial_number = ANY($1)
       ORDER BY serial_number, time DESC`,
      [serialNumbers]
    );
    
    const metricsMap = new Map();
    for (const row of result.rows) {
      metricsMap.set(row.serial_number, {
        rx_signal_dbm: row.rx_signal_dbm ?? 0,
        cpu_usage_pct: row.cpu_usage_pct ?? 0,
        mem_usage_pct: row.mem_usage_pct ?? 0,
      });
    }
    return metricsMap;
  } catch (error) {
    logger.error({ error }, 'Error fetching metrics batch');
    return new Map();
  }
}

export class DeviceService {
  static async list(params: ListCpesParams = {}): Promise<CpeEntity[]> {
    const {
      serialNumber: snFilter, model, firmware, status: statusFilter,
      ipAddress: ipFilter, pppoeUser: pppoeFilter, wanMac: macFilter,
      productClass, hardwareVersion,
    } = params;

    const pendingDevices = await cpeRepo.findPending();
    const pendingCpes = pendingDevices.map(fromDocument);

    const query: Record<string, any> = {};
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

    // Pre-fetch all metrics in batch to avoid N+1 queries
    const serialNumbers = devices.map((d: any) => d.DeviceID?.SerialNumber).filter(Boolean);
    const metricsBatch = await getMetricsBatch(serialNumbers);

    // Process devices with batch metrics
    const genieacsCpes = await Promise.all(
      devices.map(async (device: any) => {
        const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
        const hwVersion = device['InternetGatewayDevice.DeviceInfo.HardwareVersion']?._value ||
          device['Device.DeviceInfo.HardwareVersion']?._value || 'V1.0';

        if (hardwareVersion && hwVersion !== hardwareVersion) return null;

        // Use batch metrics instead of individual queries
        const serialNumber = device.DeviceID?.SerialNumber;
        const batchMetrics = serialNumber ? metricsBatch.get(serialNumber) : null;
        
        let realSignal = batchMetrics?.rx_signal_dbm ?? 0;
        const realCpu = batchMetrics?.cpu_usage_pct ?? 0;
        const realMem = batchMetrics?.mem_usage_pct ?? 0;

        // Try to get optical signal from GenieACS
        try {
          const opticalSignal = await GenieAcsService.getOpticalSignal(device._id);
          if (opticalSignal != null) realSignal = opticalSignal;
        } catch {
          // fallback to batch metrics
        }

        const metrics = {
          status: realSignal > -25 ? 'Online' : 'Warning',
          latency: 0,
          packetLoss: 0,
          trafficRx: 0,
          trafficTx: 0,
          lastCheck: new Date(),
        };

        const cpe = fromGenieAcsDevice(device, metrics, realSignal, realCpu, realMem);

        if (statusFilter && cpe.status !== statusFilter) return null;
        if (ipFilter && !cpe.ipAddress.toLowerCase().includes(ipFilter.toLowerCase())) return null;
        if (pppoeFilter && !cpe.pppoeUser.toLowerCase().includes(pppoeFilter.toLowerCase())) return null;
        if (macFilter && !cpe.macAddress.toLowerCase().includes(macFilter.toLowerCase())) return null;

        return cpe;
      })
    );

    return [...pendingCpes, ...genieacsCpes.filter((c): c is CpeEntity => c !== null)];
  }

  static async getById(id: string): Promise<CpeEntity> {
    const devices = await GenieAcsService.getDevices({ _id: id });
    if (!devices || devices.length === 0) throw new NotFoundError('Dispositivo');

    const device = devices[0];
    const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
    const serialNumber = device.DeviceID?.SerialNumber;

    // Use batch metrics helper for single device too
    const metricsBatch = serialNumber ? await getMetricsBatch([serialNumber]) : new Map();
    const batchMetrics = serialNumber ? metricsBatch.get(serialNumber) : null;

    let opticalSignal = batchMetrics?.rx_signal_dbm ?? 0;
    const realCpu = batchMetrics?.cpu_usage_pct ?? 0;
    const realMem = batchMetrics?.mem_usage_pct ?? 0;

    // Try to get optical signal from GenieACS
    try {
      const signal = await GenieAcsService.getOpticalSignal(device._id);
      if (signal != null) opticalSignal = signal;
    } catch {
      // fallback to batch metrics
    }

    const metrics = {
      status: opticalSignal > -25 ? 'Online' : 'Warning',
      latency: 0,
      packetLoss: 0,
      trafficRx: 0,
      trafficTx: 0,
      lastCheck: new Date(),
    };

    return fromGenieAcsDevice(device, metrics, opticalSignal, realCpu, realMem);
  }

  static async create(params: {
    serialNumber: string;
    modelName: string;
    ipAddress?: string;
    pppoeUser?: string;
    userEmail: string;
  }): Promise<{
    id: string;
    serialNumber: string;
    modelName: string;
    ipAddress?: string;
    pppoeUser?: string;
    status: string;
    genieAcsId: string | null;
    createdAt?: Date;
  }> {
    const { serialNumber, modelName, ipAddress, pppoeUser, userEmail } = params;

    if (!serialNumber || !modelName) {
      throw new ValidationError('serialNumber e modelName são obrigatórios');
    }

    const newDevice = await GenieAcsService.registerDevice({
      serialNumber, modelName, ipAddress, pppoeUser,
    });

    await AuditLog.create({
      deviceId: newDevice._id?.toString() || serialNumber,
      serialNumber: newDevice.serialNumber,
      action: 'Add Device',
      details: `Dispositivo ${modelName} adicionado manualmente. IP: ${ipAddress || 'N/A'} | Status: ${newDevice.status}`,
      user: userEmail || 'unknown',
      status: 'Sucesso',
      timestamp: new Date(),
    });

    return {
      id: newDevice._id?.toString() || serialNumber,
      serialNumber: newDevice.serialNumber,
      modelName: newDevice.modelName,
      ipAddress: newDevice.ipAddress,
      pppoeUser: newDevice.pppoeUser,
      status: newDevice.status,
      genieAcsId: newDevice.genieAcsId || null,
      createdAt: newDevice.createdAt,
    };
  }

  static async update(id: string, updates: Record<string, any>, userEmail: string): Promise<{ mongoUpdated: boolean }> {
    const updated = await cpeRepo.updateOne(
      { $or: [{ _id: id }, { serialNumber: id }, { genieAcsId: id }] },
      { $set: updates }
    );

    await AuditLog.create({
      deviceId: id,
      serialNumber: 'N/A',
      action: 'Update CPE Metadata',
      details: `Dados do dispositivo atualizados${updated ? '' : ' (MongoDB: não encontrado)'}`,
      user: userEmail || 'unknown',
      status: 'Sucesso',
      timestamp: new Date(),
    });

    return { mongoUpdated: !!updated };
  }

  static async delete(id: string, userEmail: string): Promise<{ mongoDeleted: boolean; genieAcsDeleted: boolean }> {
    // 1. Buscar o CPE no MongoDB para obter o genieAcsId correto
    const cpe = await cpeRepo.findOne({
      $or: [{ _id: id }, { serialNumber: id }, { genieAcsId: id }],
    });

    // 2. Tentar deletar do GenieACS usando o genieAcsId ou serialNumber (não o _id do MongoDB)
    let genieAcsDeleted = false;
    if (cpe) {
      const acsDeviceId = cpe.genieAcsId || cpe.serialNumber;
      try {
        await GenieAcsService.deleteDevice(acsDeviceId);
        genieAcsDeleted = true;
      } catch (err) {
        logger.warn({ deviceId: id, acsDeviceId, error: err }, 'GenieACS delete failed, continuing with MongoDB deletion');
      }
    }

    // 3. Deletar do MongoDB
    const mongoResult = await cpeRepo.deleteOne({
      $or: [{ _id: id }, { serialNumber: id }, { genieAcsId: id }],
    });

    await AuditLog.create({
      deviceId: id,
      serialNumber: mongoResult?.serialNumber || 'N/A',
      action: 'Delete CPE',
      details: `Dispositivo removido${genieAcsDeleted ? ' do GenieACS' : ''}${mongoResult ? ' e do MongoDB' : ''}`,
      user: userEmail || 'admin',
      status: genieAcsDeleted ? 'Sucesso' : 'Parcial (somente MongoDB)',
      timestamp: new Date(),
    });

    return { mongoDeleted: !!mongoResult, genieAcsDeleted };
  }

  static async getHealth(id: string): Promise<{
    status: string;
    uptime: number;
    lastInform: string;
    latency: number;
    packetLoss: number;
    lastCheck: string;
  }> {
    const devices = await GenieAcsService.getDevices({ _id: id });
    if (!devices || devices.length === 0) throw new NotFoundError('Dispositivo');

    const device = devices[0];
    const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value || '127.0.0.1';
    const metrics = await MonitoringService.getDeviceMetrics(ip === '127.0.0.1' ? '127.0.0.1' : ip);

    return {
      status: metrics.status,
      uptime: device['InternetGatewayDevice.DeviceInfo.UpTime']?._value || device['Device.DeviceInfo.UpTime']?._value || 0,
      lastInform: device.lastInform,
      latency: metrics.latency,
      packetLoss: metrics.packetLoss,
      lastCheck: metrics.lastCheck.toISOString(),
    };
  }
}

const cpeRepo = new CpeRepository();
