import { inject, injectable } from "tsyringe";
import { CpeRepository } from "../cpe.repository";
import { CpeGenieAdapter } from "../adapters/cpe-genie.adapter";
import { CpeEntity, type CpeStatus } from "../entities/cpe.entity";
import { fromDocument, fromGenieAcsDevice } from "../mappers/cpe.mapper";
import type { GenieAcsDevice } from "../types/genie-acs-device.type";
import { NotFoundError } from "../../../core/utils/errorClasses";
import logger from "../../../core/logger/logger";
import { metricsPool as pool } from "../../../infra/database/pg";
import MonitoringService from "../../monitoring/monitoring.service";
import { CpeCache } from "../../../infra/cache/cpe-cache";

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

interface BatchMetricRow {
    rx_signal_dbm: number | null;
    cpu_usage_pct: number;
    mem_usage_pct: number;
    status: string | null;
}

export function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function resolveDeviceStatus(opticalSignal: number | null, lastMetricStatus?: string | null): CpeStatus {
    if (lastMetricStatus === "Offline") return "Offline";
    if (opticalSignal !== null) {
        return opticalSignal > -25 ? "Online" : "Warning";
    }
    if (lastMetricStatus === "Online" || lastMetricStatus === "Warning") {
        return lastMetricStatus;
    }
    return "Offline";
}

function extractDeviceIp(device: GenieAcsDevice): string | null {
    const ip =
        device["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress"]
            ?._value ||
        device["Device.PPP.Interface.1.IPCP.LocalIPAddress"]?._value ||
        device["Device.IP.Interface.1.IPv4Address.1.IPAddress"]?._value ||
        null;

    if (!ip || ip === "127.0.0.1") return null;
    return ip;
}

function matchesPendingFilters(cpe: CpeEntity, params: ListCpesParams): boolean {
    if (params.status && cpe.status !== params.status) return false;
    if (params.serialNumber && !cpe.serialNumber.toLowerCase().includes(params.serialNumber.toLowerCase())) {
        return false;
    }
    if (params.productClass && cpe.productClass !== params.productClass) return false;
    if (params.model && cpe.modelName !== params.model) return false;
    if (params.hardwareVersion && cpe.hardwareVersion !== params.hardwareVersion) return false;
    if (params.firmware && !cpe.softwareVersion.toLowerCase().includes(params.firmware.toLowerCase())) return false;
    if (params.ipAddress && !cpe.ipAddress.toLowerCase().includes(params.ipAddress.toLowerCase())) return false;
    if (params.pppoeUser && !cpe.pppoeUser.toLowerCase().includes(params.pppoeUser.toLowerCase())) return false;
    if (params.wanMac && !cpe.macAddress.toLowerCase().includes(params.wanMac.toLowerCase())) return false;
    return true;
}

@injectable()
export class CpeQueryService {
    constructor(
        @inject(CpeRepository) private readonly cpeRepo: CpeRepository,
        @inject(CpeGenieAdapter) private readonly genieAdapter: CpeGenieAdapter,
        @inject(CpeCache) private readonly cache: CpeCache,
    ) {}

    private async getMetricsBatch(serialNumbers: string[]): Promise<Map<string, BatchMetricRow>> {
        if (serialNumbers.length === 0) return new Map();

        try {
            const result = await pool.query(
                `SELECT DISTINCT ON (serial_number)
          serial_number, rx_signal_dbm, cpu_usage_pct, mem_usage_pct, status
         FROM device_metrics
         WHERE serial_number = ANY($1)
         ORDER BY serial_number, time DESC`,
                [serialNumbers],
            );

            const metricsMap = new Map<string, BatchMetricRow>();
            for (const row of result.rows) {
                metricsMap.set(row.serial_number, {
                    rx_signal_dbm: row.rx_signal_dbm != null ? Number(row.rx_signal_dbm) : null,
                    cpu_usage_pct: row.cpu_usage_pct ?? 0,
                    mem_usage_pct: row.mem_usage_pct ?? 0,
                    status: row.status ?? null,
                });
            }
            return metricsMap;
        } catch (error) {
            logger.error({ error }, "Error fetching metrics batch");
            return new Map();
        }
    }

    async list(params: ListCpesParams = {}): Promise<CpeEntity[]> {
        const cacheKey = this.cache.buildListKey(params as Record<string, unknown>);
        try {
            const cached = await this.cache.getListCache(cacheKey);
            if (cached) {
                logger.debug({ cacheKey }, "[CpeQueryService] list cache hit");
                return cached;
            }
        } catch {
            logger.debug({ cacheKey }, "[CpeQueryService] list cache unavailable");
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
        const pendingCpes = pendingDevices.map(fromDocument).filter(cpe => matchesPendingFilters(cpe, params));

        if (productClass && model && productClass !== model) {
            return pendingCpes;
        }

        const query: Record<string, unknown> = {};
        const effectiveProductClass = productClass || model;
        if (effectiveProductClass) {
            query["DeviceID.ProductClass"] = effectiveProductClass;
        }
        if (snFilter) {
            query["DeviceID.SerialNumber"] = {
                $regex: escapeRegex(snFilter),
                $options: "i",
            };
        }
        if (firmware) {
            const escapedFirmware = escapeRegex(firmware);
            query.$or = [
                {
                    "InternetGatewayDevice.DeviceInfo.SoftwareVersion": {
                        $regex: escapedFirmware,
                        $options: "i",
                    },
                },
                {
                    "Device.DeviceInfo.SoftwareVersion": {
                        $regex: escapedFirmware,
                        $options: "i",
                    },
                },
            ];
        }

        const devices: GenieAcsDevice[] = await this.genieAdapter.getDevices(query);

        const serialNumbers: string[] = devices
            .map(d => d.DeviceID?.SerialNumber)
            .filter((v: string | undefined): v is string => Boolean(v));
        const metricsBatch = await this.getMetricsBatch(serialNumbers);

        const deviceIds: string[] = devices.map(d => d._id).filter((v: string | undefined): v is string => Boolean(v));
        let opticalBatch = new Map<string, number>();
        try {
            if (deviceIds.length > 0) {
                opticalBatch = await this.genieAdapter.getOpticalBatch(deviceIds);
            }
        } catch (err) {
            logger.warn({ err }, "[CpeQueryService] getOpticalBatch failed, using metrics fallback");
            opticalBatch = new Map();
        }

        const genieacsCpes: (CpeEntity | null)[] = devices.map((device): CpeEntity | null => {
            const hwVersion: string =
                device["InternetGatewayDevice.DeviceInfo.HardwareVersion"]?._value ||
                device["Device.DeviceInfo.HardwareVersion"]?._value ||
                "N/A";

            if (hardwareVersion && hwVersion !== hardwareVersion) return null;

            const serialNumber: string | undefined = device.DeviceID?.SerialNumber as string | undefined;
            const batchMetrics = serialNumber ? metricsBatch.get(serialNumber) : null;

            let realSignal: number | null = batchMetrics?.rx_signal_dbm ?? null;
            const opticalFromBatch = opticalBatch.get(device._id as string);
            if (opticalFromBatch != null) realSignal = opticalFromBatch;

            const realCpu: number = batchMetrics?.cpu_usage_pct ?? 0;
            const realMem: number = batchMetrics?.mem_usage_pct ?? 0;
            const resolvedStatus = resolveDeviceStatus(realSignal, batchMetrics?.status);

            const metrics = {
                status: resolvedStatus,
                latency: 0,
                packetLoss: 0,
                trafficRx: 0,
                trafficTx: 0,
                lastCheck: new Date(),
            };

            const cpe = fromGenieAcsDevice(device, metrics, realSignal ?? 0, realCpu, realMem);

            if (statusFilter && cpe.status !== statusFilter) return null;
            if (ipFilter && !cpe.ipAddress.toLowerCase().includes(ipFilter.toLowerCase())) return null;
            if (pppoeFilter && !cpe.pppoeUser.toLowerCase().includes(pppoeFilter.toLowerCase())) return null;
            if (macFilter && !cpe.macAddress.toLowerCase().includes(macFilter.toLowerCase())) return null;

            return cpe;
        });

        const result = [...pendingCpes, ...genieacsCpes.filter((c): c is CpeEntity => c !== null)];

        try {
            await this.cache.setListCache(cacheKey, result, 30);
        } catch (err) {
            logger.warn({ err }, "[CpeQueryService] setListCache failed");
        }

        return result;
    }

    async getById(id: string): Promise<CpeEntity> {
        try {
            const cached = await this.cache.getByIdCache(id);
            if (cached) {
                logger.debug({ id }, "[CpeQueryService] getById cache hit");
                return cached;
            }
        } catch {
            logger.debug({ id }, "[CpeQueryService] getById cache unavailable");
        }

        const devices: GenieAcsDevice[] = await this.genieAdapter.getDevices({ _id: id });
        if (!devices || devices.length === 0) throw new NotFoundError("Dispositivo");

        const device = devices[0] as GenieAcsDevice;
        const serialNumber: string | undefined = device.DeviceID?.SerialNumber;

        const metricsBatch = serialNumber ? await this.getMetricsBatch([serialNumber]) : new Map<string, BatchMetricRow>();
        const batchMetrics = serialNumber ? metricsBatch.get(serialNumber) : null;

        let opticalSignal: number | null = batchMetrics?.rx_signal_dbm ?? null;
        const realCpu: number = batchMetrics?.cpu_usage_pct ?? 0;
        const realMem: number = batchMetrics?.mem_usage_pct ?? 0;

        try {
            const batch = await this.genieAdapter.getOpticalBatch([device._id as string]);
            const fromBatch = batch.get(device._id as string);
            if (fromBatch != null) opticalSignal = fromBatch;
        } catch {
            try {
                const signal = await this.genieAdapter.getOpticalSignal(device._id as string);
                if (signal != null) opticalSignal = signal;
            } catch {
                logger.debug({ id }, "[CpeQueryService] optical signal fallback to metrics batch");
            }
        }

        const metrics = {
            status: resolveDeviceStatus(opticalSignal, batchMetrics?.status),
            latency: 0,
            packetLoss: 0,
            trafficRx: 0,
            trafficTx: 0,
            lastCheck: new Date(),
        };

        const cpe = fromGenieAcsDevice(device, metrics, opticalSignal ?? 0, realCpu, realMem);

        try {
            await this.cache.setByIdCache(id, cpe, 30);
        } catch (err) {
            logger.warn({ err, id }, "[CpeQueryService] setByIdCache failed");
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
        const devices: GenieAcsDevice[] = await this.genieAdapter.getDevices({ _id: id });
        if (!devices || devices.length === 0) throw new NotFoundError("Dispositivo");

        const device = devices[0] as GenieAcsDevice;
        const uptime =
            device["InternetGatewayDevice.DeviceInfo.UpTime"]?._value ||
            device["Device.DeviceInfo.UpTime"]?._value ||
            0;
        const lastInform = device.lastInform ?? new Date().toISOString();
        const ip = extractDeviceIp(device);

        if (!ip) {
            return {
                status: "Offline",
                uptime,
                lastInform,
                latency: 0,
                packetLoss: 100,
                lastCheck: new Date().toISOString(),
            };
        }

        const metrics = await MonitoringService.getDeviceMetrics(ip);

        return {
            status: metrics.status,
            uptime,
            lastInform,
            latency: metrics.latency,
            packetLoss: metrics.packetLoss,
            lastCheck: metrics.lastCheck.toISOString(),
        };
    }
}

export default CpeQueryService;
