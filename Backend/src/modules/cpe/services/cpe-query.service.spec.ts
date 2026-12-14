import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { CpeQueryService, escapeRegex, resolveDeviceStatus } from "./cpe-query.service";
import type { CpeRepository } from "../cpe.repository";
import type { CpeGenieAdapter } from "../adapters/cpe-genie.adapter";
import type { CpeCache } from "../../../infra/cache/cpe-cache";
import type { GenieAcsDevice } from "../types/genie-acs-device.type";
import type { ICpeModel } from "../models/cpe.model";
import { metricsPool } from "../../../infra/database/pg";
import MonitoringService from "../../monitoring/monitoring.service";

function makeService(deps?: {
    repo?: Partial<CpeRepository>;
    adapter?: Partial<CpeGenieAdapter>;
    cache?: Partial<CpeCache>;
}): CpeQueryService {
    const defaultCache: Partial<CpeCache> = {
        buildListKey: jest.fn<CpeCache["buildListKey"]>().mockReturnValue("list:key"),
        getListCache: jest.fn<CpeCache["getListCache"]>().mockResolvedValue(null),
        setListCache: jest.fn<CpeCache["setListCache"]>().mockResolvedValue(undefined),
        getByIdCache: jest.fn<CpeCache["getByIdCache"]>().mockResolvedValue(null),
        setByIdCache: jest.fn<CpeCache["setByIdCache"]>().mockResolvedValue(undefined),
        ...deps?.cache,
    };

    return new CpeQueryService(
        (deps?.repo ?? {}) as unknown as CpeRepository,
        (deps?.adapter ?? {}) as unknown as CpeGenieAdapter,
        defaultCache as unknown as CpeCache,
    );
}

describe("CpeQueryService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
        jest.spyOn(metricsPool, "query").mockResolvedValue({ rows: [] } as never);
    });

    describe("resolveDeviceStatus", () => {
        it("retorna Offline quando não há leitura óptica nem métrica online", () => {
            expect(resolveDeviceStatus(null, null)).toBe("Offline");
        });

        it("retorna Online para sinal acima de -25 dBm e Warning para sinal crítico", () => {
            expect(resolveDeviceStatus(-20, null)).toBe("Online");
            expect(resolveDeviceStatus(-27, null)).toBe("Warning");
        });

        it("preserva Offline quando última métrica de ping indica Offline", () => {
            expect(resolveDeviceStatus(-18, "Offline")).toBe("Offline");
        });
    });

    describe("escapeRegex", () => {
        it("escapa metacaracteres especiais", () => {
            expect(escapeRegex("SN[123].*(a+b)?")).toBe("SN\\[123\\]\\.\\*\\(a\\+b\\)\\?");
        });
    });

    describe("list", () => {
        it("filtra CPEs Pending conforme status e escapa regex em serialNumber e firmware", async () => {
            const pendingDoc = {
                _id: "507f1f77bcf86cd799439011",
                serialNumber: "PEND-001",
                modelName: "HG8245",
                status: "Pending",
                ipAddress: "10.0.0.5",
                pppoeUser: "pend@isp",
                genieAcsId: null,
                createdAt: new Date("2026-12-01T00:00:00.000Z"),
            } as unknown as ICpeModel;

            const genieDevice: GenieAcsDevice = {
                _id: "dev-1",
                DeviceID: { SerialNumber: "SN[1]", ProductClass: "AX1800" },
                "Device.IP.Interface.1.IPv4Address.1.IPAddress": { _value: "10.10.0.2" },
            };

            const findPending = jest.fn<CpeRepository["findPending"]>().mockResolvedValue([pendingDoc]);
            const getDevices = jest.fn<CpeGenieAdapter["getDevices"]>().mockResolvedValue([genieDevice]);
            const getOpticalBatch = jest
                .fn<CpeGenieAdapter["getOpticalBatch"]>()
                .mockResolvedValue(new Map([["dev-1", -19]]));

            const service = makeService({
                repo: { findPending },
                adapter: { getDevices, getOpticalBatch },
            });

            const onlineOnly = await service.list({ status: "Online", serialNumber: "SN[1]", firmware: "v1.0(a)" });

            expect(getDevices).toHaveBeenCalledWith({
                "DeviceID.SerialNumber": { $regex: "SN\\[1\\]", $options: "i" },
                $or: [
                    { "InternetGatewayDevice.DeviceInfo.SoftwareVersion": { $regex: "v1\\.0\\(a\\)", $options: "i" } },
                    { "Device.DeviceInfo.SoftwareVersion": { $regex: "v1\\.0\\(a\\)", $options: "i" } },
                ],
            });
            expect(onlineOnly).toHaveLength(1);
            expect(onlineOnly[0]?.id).toBe("dev-1");
            expect(onlineOnly[0]?.status).toBe("Online");
        });

        it("não deixa model sobrescrever productClass quando ambos divergem", async () => {
            const findPending = jest.fn<CpeRepository["findPending"]>().mockResolvedValue([]);
            const getDevices = jest.fn<CpeGenieAdapter["getDevices"]>().mockResolvedValue([]);
            const service = makeService({ repo: { findPending }, adapter: { getDevices } });

            const result = await service.list({ productClass: "AX1800", model: "F670L" });

            expect(result).toEqual([]);
            expect(getDevices).not.toHaveBeenCalled();
        });

        it("marca dispositivo sem sinal óptico nem métrica como Offline", async () => {
            const genieDevice: GenieAcsDevice = {
                _id: "dev-no-signal",
                DeviceID: { SerialNumber: "SN-NOSIG", ProductClass: "AX1800" },
            };

            const findPending = jest.fn<CpeRepository["findPending"]>().mockResolvedValue([]);
            const getDevices = jest.fn<CpeGenieAdapter["getDevices"]>().mockResolvedValue([genieDevice]);
            const getOpticalBatch = jest.fn<CpeGenieAdapter["getOpticalBatch"]>().mockResolvedValue(new Map());

            const service = makeService({
                repo: { findPending },
                adapter: { getDevices, getOpticalBatch },
            });

            const result = await service.list();
            expect(result[0]?.status).toBe("Offline");
        });
    });

    describe("getHealth", () => {
        it("não chama MonitoringService para 127.0.0.1 quando IP está ausente", async () => {
            const getMetricsSpy = jest.spyOn(MonitoringService, "getDeviceMetrics");
            const getDevices = jest.fn<CpeGenieAdapter["getDevices"]>().mockResolvedValue([
                {
                    _id: "dev-no-ip",
                    "Device.DeviceInfo.UpTime": { _value: 120 },
                    lastInform: "2026-12-14T10:00:00.000Z",
                },
            ]);

            const service = makeService({ adapter: { getDevices } });
            const health = await service.getHealth("dev-no-ip");

            expect(getMetricsSpy).not.toHaveBeenCalled();
            expect(health.status).toBe("Offline");
            expect(health.packetLoss).toBe(100);
            expect(health.uptime).toBe(120);
        });

        it("usa IP TR-181 para consultar métricas reais", async () => {
            const getMetricsSpy = jest.spyOn(MonitoringService, "getDeviceMetrics").mockResolvedValue({
                status: "Online",
                latency: 14,
                packetLoss: 0,
                trafficRx: 0,
                trafficTx: 0,
                lastCheck: new Date("2026-12-14T10:05:00.000Z"),
            });
            const getDevices = jest.fn<CpeGenieAdapter["getDevices"]>().mockResolvedValue([
                {
                    _id: "dev-tr181",
                    "Device.IP.Interface.1.IPv4Address.1.IPAddress": { _value: "198.51.100.10" },
                    "Device.DeviceInfo.UpTime": { _value: 900 },
                },
            ]);

            const service = makeService({ adapter: { getDevices } });
            const health = await service.getHealth("dev-tr181");

            expect(getMetricsSpy).toHaveBeenCalledWith("198.51.100.10");
            expect(health.status).toBe("Online");
            expect(health.latency).toBe(14);
        });
    });
});
