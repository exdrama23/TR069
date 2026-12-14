import "reflect-metadata";
import { jest, beforeEach, describe, expect, it } from "@jest/globals";
import { CpeQueryService } from "../../modules/cpe/services/cpe-query.service";
import type { CpeRepository } from "../../modules/cpe/cpe.repository";
import type { CpeGenieAdapter } from "../../modules/cpe/adapters/cpe-genie.adapter";
import type { CpeCache } from "../../infra/cache/cpe-cache";
import type { GenieAcsDevice } from "../../modules/cpe/types/genie-acs-device.type";
import MonitoringService from "../../modules/monitoring/monitoring.service";
import { metricsPool as pool } from "../../infra/database/pg";
import { NotFoundError } from "../../core/utils/errorClasses";

const mockDevice = {
    _id: "507f191e810c19729de860ea",
    DeviceID: { SerialNumber: "GPON123", ProductClass: "F670L" },
    "InternetGatewayDevice.DeviceInfo.SoftwareVersion": { _value: "V3.2.1" },
    "InternetGatewayDevice.DeviceInfo.UpTime": { _value: 86400 },
    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress": {
        _value: "177.10.20.30",
    },
    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username": { _value: "user@pppoe" },
    "InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress": { _value: "AA:BB:CC:DD:EE:FF" },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID": { _value: "WiFi-2G" },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel": { _value: 6 },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable": { _value: true },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID": { _value: "WiFi-5G" },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel": { _value: 36 },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable": { _value: true },
    lastInform: "2026-06-17T10:00:00.000Z",
} as unknown as GenieAcsDevice;

function makeService(overrides?: {
    devices?: GenieAcsDevice[];
    opticalBatch?: Map<string, number>;
    pending?: unknown[];
    listCache?: null;
}): CpeQueryService {
    const adapter = {
        getDevices: async () => overrides?.devices ?? [],
        getOpticalBatch: async () => overrides?.opticalBatch ?? new Map<string, number>(),
        getOpticalSignal: async () => null,
    } as unknown as CpeGenieAdapter;
    const cache = {
        buildListKey: () => "test-key",
        getListCache: async () => overrides?.listCache ?? null,
        setListCache: async () => undefined,
        getByIdCache: async () => null,
        setByIdCache: async () => undefined,
    } as unknown as CpeCache;
    const repo = {
        findPending: async () => overrides?.pending ?? [],
    } as unknown as CpeRepository;
    return new CpeQueryService(repo, adapter, cache);
}

describe("CpeQueryService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
        jest.spyOn(pool, "query").mockResolvedValue({ rows: [] } as never);
    });

    describe("getById", () => {
        it("throws NotFound when device does not exist", async () => {
            const service = makeService({ devices: [] });

            await expect(service.getById("507f191e810c19729de860ea")).rejects.toThrow(NotFoundError);
        });

        it("returns device data with metrics", async () => {
            const service = makeService({
                devices: [mockDevice],
                opticalBatch: new Map([["507f191e810c19729de860ea", -20]]),
            });

            const cpe = await service.getById("507f191e810c19729de860ea");

            expect(cpe).toMatchObject({
                id: "507f191e810c19729de860ea",
                serialNumber: "GPON123",
                modelName: "F670L",
                status: "Online",
                latency: 0,
            });
        });
    });

    describe("getHealth", () => {
        it("returns health data for a device", async () => {
            jest.spyOn(MonitoringService, "getDeviceMetrics").mockResolvedValue({
                latency: 15,
                packetLoss: 0,
                trafficRx: 0,
                trafficTx: 0,
                status: "Online",
                lastCheck: new Date(),
            });
            const service = makeService({ devices: [mockDevice] });

            const health = await service.getHealth("507f191e810c19729de860ea");

            expect(health).toMatchObject({ status: "Online", uptime: 86400, latency: 15 });
        });
    });

    describe("list", () => {
        it("returns combined pending and GenieACS devices", async () => {
            const service = makeService({ devices: [], pending: [] });

            const cpes = await service.list({});

            expect(cpes).toEqual([]);
        });
    });
});
