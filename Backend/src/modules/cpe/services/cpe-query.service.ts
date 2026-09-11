import { inject, injectable } from 'tsyringe';
import { CpeRepository } from '../cpe.repository';
import { CpeGenieAdapter } from '../adapters/cpe-genie.adapter';
import { CpeEntity } from '../entities/cpe.entity';
import { fromDocument, fromGenieAcsDevice } from '../mappers/cpe.mapper';
import { NotFoundError } from '../../../core/utils/errorClasses';
import logger from '../../../core/logger/logger';
import { metricsPool as pool } from '../../../infra/database/pg';
import MonitoringService from '../../monitoring/monitoring.service';
import { CpeCache } from '../../../infra/cache/cpe-cache';

// TODO: adapter já em uso via CpeGenieAdapter. Se precisar trocar implementação direta de
// GenieAcsService, ajustar apenas o adapter (../adapters/cpe-genie.adapter) — este serviço
// permanece desacoplado.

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
 * CpeQueryService — camada de LEITURA/QUERY extraída de cpe.service.ts (Phase 3)
 * Fase 5 P4: N+1 corrigido + Redis Cache
 *
 * - getMetricsBatch: batch único em device_metrics (evita N+1)
 * - getOpticalBatch: 1 chamada NBI com projection de OPTICAL_PATHS (evita N*getOpticalSignal)
 * - list: pendingDevices via cpeRepo.findPending(), query building GenieACS,
 *         genieAdapter.getDevices (única), batch metrics + batch optical,
 *         mapeamento síncrono sem Promise.all com I/O por device, filtros pós-mapeamento
 * - Cache Redis (CpeCache) com fallback silencioso
 */
@injectable()
export class CpeQueryService {
  constructor(
    @inject(CpeRepository) private readonly cpeRepo: CpeRepository,
    @inject(CpeGenieAdapter) private readonly genieAdapter: CpeGenieAdapter,
    @inject(CpeCache) private readonly cache: CpeCache,
  ) {}

  /**
   * Helper para buscar métricas de múltiplos dispositivos em lote.
   * Reduz N+1 queries para 1 batch query em device_metrics.
   */
  private async getMetricsBatch(
    serialNumbers: string[],
  ): Promise<Map<string, { rx_signal_dbm: number; cpu_usage_pct: number; mem_usage_pct: number }>> {
    if (serialNumbers.length === 0) return new Map();

    try {
      const result = await pool.query(
        `SELECT DISTINCT ON (serial_number) 
          serial_number, rx_signal_dbm, cpu_usage_pct, mem_usage_pct
         FROM device_metrics 
         WHERE serial_number = ANY($1)
         ORDER BY serial_number, time DESC`,
        [serialNumbers],
      );

      const metricsMap = new Map<string, { rx_signal_dbm: number; cpu_usage_pct: number; mem_usage_pct: number }>();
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

  async list(params: ListCpesParams = {}): Promise<CpeEntity[]> {
    // 1. Cache hit?
    const cacheKey = this.cache.buildListKey(params as Record<string, unknown>);
    try {
      const cached = await this.cache.getListCache(cacheKey);
      if (cached) {
        logger.debug({ cacheKey }, '[CpeQueryService] list cache hit');
        return cached;
      }
    } catch {
      // fallback to DB on Redis error
    }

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
    } = params;

    const pendingDevices = await this.cpeRepo.findPending();
    const pendingCpes = pendingDevices.map(fromDocument);

    const query: Record<string, unknown> = {};
    if (productClass) (query as Record<string, unknown>)['DeviceID.ProductClass'] = productClass;
    if (model) (query as Record<string, unknown>)['DeviceID.ProductClass'] = model;
    if (snFilter) (query as Record<string, unknown>)['DeviceID.SerialNumber'] = { $regex: snFilter, $options: 'i' };
    if (firmware) {
      (query as Record<string, unknown>).$or = [
        { 'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { $regex: firmware, $options: 'i' } },
        { 'Device.DeviceInfo.SoftwareVersion': { $regex: firmware, $options: 'i' } },
      ];
    }

    const devices: any[] = await this.genieAdapter.getDevices(query);

    // Pre-fetch all metrics in batch to avoid N+1 queries
    const serialNumbers: string[] = devices
      .map((d: any) => d.DeviceID?.SerialNumber as string | undefined)
      .filter((v: string | undefined): v is string => Boolean(v));
    const metricsBatch = await this.getMetricsBatch(serialNumbers);

    // Batch optical signals in 1 NBI call (evita N*HTTP)
    const deviceIds: string[] = devices
      .map((d: any) => d._id as string | undefined)
      .filter((v: string | undefined): v is string => Boolean(v));
    let opticalBatch = new Map<string, number>();
    try {
      if (deviceIds.length > 0) {
        opticalBatch = await this.genieAdapter.getOpticalBatch(deviceIds);
      }
    } catch (err) {
      logger.warn({ err }, '[CpeQueryService] getOpticalBatch failed, using metrics fallback');
      opticalBatch = new Map();
    }

    // Process devices com mapeamento SÍNCRONO (CPU only, sem I/O por device)
    const genieacsCpes: (CpeEntity | null)[] = devices.map((device: any): CpeEntity | null => {
      const hwVersion: string =
        device['InternetGatewayDevice.DeviceInfo.HardwareVersion']?._value ||
        device['Device.DeviceInfo.HardwareVersion']?._value ||
        'V1.0';

      if (hardwareVersion && hwVersion !== hardwareVersion) return null;

      const serialNumber: string | undefined = device.DeviceID?.SerialNumber as string | undefined;
      const batchMetrics = serialNumber ? metricsBatch.get(serialNumber) : null;

      // getMetricsBatch é fonte primária; opticalBatch sobrescreve se existir (1 chamada batch)
      let realSignal: number = batchMetrics?.rx_signal_dbm ?? 0;
      const opticalFromBatch = opticalBatch.get(device._id as string);
      if (opticalFromBatch != null) realSignal = opticalFromBatch;
      const realCpu: number = batchMetrics?.cpu_usage_pct ?? 0;
      const realMem: number = batchMetrics?.mem_usage_pct ?? 0;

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
    });

    const result = [...pendingCpes, ...genieacsCpes.filter((c): c is CpeEntity => c !== null)];

    // 2. Cache set (fire-and-forget com try/catch)
    try {
      await this.cache.setListCache(cacheKey, result, 30);
    } catch (err) {
      logger.warn({ err }, '[CpeQueryService] setListCache failed');
    }

    return result;
  }

  async getById(id: string): Promise<CpeEntity> {
    // Cache por ID
    try {
      const cached = await this.cache.getByIdCache(id);
      if (cached) {
        logger.debug({ id }, '[CpeQueryService] getById cache hit');
        return cached;
      }
    } catch {
      // fallback
    }

    const devices: any[] = await this.genieAdapter.getDevices({ _id: id });
    if (!devices || devices.length === 0) throw new NotFoundError('Dispositivo');

    const device = devices[0];
    const serialNumber: string | undefined = device.DeviceID?.SerialNumber as string | undefined;

    // Use batch metrics helper for single device too
    const metricsBatch = serialNumber ? await this.getMetricsBatch([serialNumber]) : new Map();
    const batchMetrics = serialNumber ? metricsBatch.get(serialNumber) : null;

    let opticalSignal: number = batchMetrics?.rx_signal_dbm ?? 0;
    const realCpu: number = batchMetrics?.cpu_usage_pct ?? 0;
    const realMem: number = batchMetrics?.mem_usage_pct ?? 0;

    // Optical via batch (1 chamada) ao invés de getOpticalSignal por device
    try {
      const batch = await this.genieAdapter.getOpticalBatch([device._id as string]);
      const fromBatch = batch.get(device._id as string);
      if (fromBatch != null) opticalSignal = fromBatch;
    } catch {
      // fallback to batch metrics; opcional: tentar getOpticalSignal cacheado
      try {
        const signal = await this.genieAdapter.getOpticalSignal(device._id as string);
        if (signal != null) opticalSignal = signal;
      } catch {
        // fallback to batch metrics
      }
    }

    const metrics = {
      status: opticalSignal > -25 ? 'Online' : 'Warning',
      latency: 0,
      packetLoss: 0,
      trafficRx: 0,
      trafficTx: 0,
      lastCheck: new Date(),
    };

    const cpe = fromGenieAcsDevice(device, metrics, opticalSignal, realCpu, realMem);

    try {
      await this.cache.setByIdCache(id, cpe, 30);
    } catch (err) {
      logger.warn({ err, id }, '[CpeQueryService] setByIdCache failed');
    }

    return cpe;
  }

  async getHealth(id: string): Promise<{
    status: string;
    uptime: number;
    lastInform: string;
    latency: number;
    packetLoss: number;
    lastCheck: string;
  }> {
    const devices: any[] = await this.genieAdapter.getDevices({ _id: id });
    if (!devices || devices.length === 0) throw new NotFoundError('Dispositivo');

    const device = devices[0];
    const ip: string =
      device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value ||
      '127.0.0.1';
    // MonitoringService é classe estática — chamada direta conforme especificado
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

export default CpeQueryService;
