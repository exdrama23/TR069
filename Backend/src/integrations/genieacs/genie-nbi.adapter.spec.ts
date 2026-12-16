import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { normalizeGenieAcsDevice } from "./genie-nbi.adapter";
import { fromGenieAcsDevice } from "../../modules/cpe/mappers/cpe.mapper";
import { WifiStrategyFactory } from "../../modules/wifi/strategies/wifi-strategy.factory";
import { Tr181Strategy, Tr098Strategy } from "../../modules/wifi/strategies/wifi.strategy";

describe("normalizeGenieAcsDevice", () => {
    it("normaliza documento aninhado TR-098 mantendo compatibilidade com mapper e discovery", () => {
        const rawTr098 = {
            _id: "001E73-F670L-ZTEGC1234567",
            _deviceId: {
                _Manufacturer: "ZTE",
                _OUI: "001E73",
                _ProductClass: "F670L",
                _SerialNumber: "ZTEGC1234567",
            },
            _lastInform: "2026-12-16T14:00:00.000Z",
            InternetGatewayDevice: {
                _object: true,
                DeviceInfo: {
                    HardwareVersion: { _value: "V2.0", _object: false },
                    SoftwareVersion: { _value: "V2.0.10", _object: false },
                    UpTime: { _value: 3600, _object: false },
                },
                WANDevice: {
                    "1": {
                        WANConnectionDevice: {
                            "1": {
                                WANPPPConnection: {
                                    "1": {
                                        ExternalIPAddress: { _value: "172.28.10.11" },
                                        Username: { _value: "joao.silva@provedor" },
                                    },
                                },
                            },
                        },
                        WANEthernetInterfaceConfig: {
                            MACAddress: { _value: "02:42:AC:1C:0A:0B" },
                        },
                    },
                },
                LANDevice: {
                    "1": {
                        LANEthernetInterfaceConfig: {
                            "1": {
                                Status: { _value: "Up" },
                                MaxBitRate: { _value: "1000" },
                            },
                        },
                        WLANConfiguration: {
                            "1": {
                                SSID: { _value: "ZTE_F670L_2G" },
                                Channel: { _value: 6 },
                                Enable: { _value: true },
                            },
                        },
                    },
                },
            },
        };

        const normalized = normalizeGenieAcsDevice(rawTr098);
        const flat = normalized as unknown as Record<string, unknown>;

        expect(normalized.DeviceID).toEqual({
            Manufacturer: "ZTE",
            OUI: "001E73",
            ProductClass: "F670L",
            SerialNumber: "ZTEGC1234567",
        });
        expect(normalized.lastInform).toBe("2026-12-16T14:00:00.000Z");
        expect(normalized.Device).toBeUndefined();
        expect(flat.InternetGatewayDevice).toBeDefined();
        expect(flat["InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig"]).toBeDefined();

        const cpe = fromGenieAcsDevice(
            normalized,
            {
                status: "Online",
                latency: 1,
                packetLoss: 0,
                trafficRx: 0,
                trafficTx: 0,
                lastCheck: new Date("2026-12-16T14:00:00.000Z"),
            },
            -19.4,
            10,
            25,
        );

        expect(cpe.serialNumber).toBe("ZTEGC1234567");
        expect(cpe.modelName).toBe("F670L");
        expect(cpe.ipAddress).toBe("172.28.10.11");
        expect(cpe.pppoeUser).toBe("joao.silva@provedor");
        expect(cpe.softwareVersion).toBe("V2.0.10");
        expect(cpe.wifi24.ssid).toBe("ZTE_F670L_2G");
    });

    it("normaliza documento aninhado TR-181 para WifiStrategyFactory, mapper e discovery", () => {
        const rawTr181 = {
            _id: "020000-OpenWrt-x86-64-OPENWRT00001",
            _deviceId: {
                _Manufacturer: "OpenWrt",
                _OUI: "020000",
                _ProductClass: "OpenWrt-x86-64",
                _SerialNumber: "OPENWRT00001",
            },
            _lastInform: "2026-12-16T14:05:00.000Z",
            Device: {
                DeviceInfo: {
                    HardwareVersion: { _value: "x86-64-VM" },
                    SoftwareVersion: { _value: "OpenWrt 23.05.5" },
                    UpTime: { _value: 720 },
                },
                IP: {
                    Interface: {
                        "1": {
                            IPv4Address: {
                                "1": {
                                    IPAddress: { _value: "172.28.10.20" },
                                },
                            },
                        },
                    },
                },
                Hosts: {
                    Host: {
                        "1": {
                            HostName: { _value: "openwrt-lan-client" },
                            IPAddress: { _value: "192.168.88.50" },
                            Active: { _value: true },
                        },
                    },
                },
                WiFi: {
                    Radio: {
                        "1": {
                            Enable: { _value: true },
                            AutoChannelEnable: { _value: false },
                            Channel: { _value: 6 },
                            OperatingChannelBandwidth: { _value: "20MHz" },
                            TransmitPower: { _value: 100 },
                        },
                    },
                    SSID: {
                        "1": {
                            SSID: { _value: "OpenWrt_CPE_2G" },
                        },
                    },
                    AccessPoint: {
                        "1": {
                            SSIDAdvertisementEnabled: { _value: true },
                            Security: {
                                ModeEnabled: { _value: "WPA2-Personal" },
                            },
                        },
                    },
                },
            },
        };

        const normalized = normalizeGenieAcsDevice(rawTr181);
        const flat = normalized as unknown as Record<string, unknown>;

        expect(normalized.Device).toBeDefined();
        expect(flat["Device.Hosts.Host"]).toBeDefined();
        expect(normalized["Device.IP.Interface.1.IPv4Address.1.IPAddress"]?._value).toBe("172.28.10.20");

        const factory = new WifiStrategyFactory(new Tr181Strategy(), new Tr098Strategy());
        const strategy = factory.detect(flat);
        expect(strategy.modelName).toBe("TR-181");
        const parsedWifi = strategy.parseDevice(flat);
        expect(parsedWifi["2.4GHz"]).toMatchObject({
            radioSettings: { enable: true, channel: 6 },
            accessPointSettings: { ssid: "OpenWrt_CPE_2G" },
        });
    });

    it("preserva payloads ja achatados vindos de mocks", () => {
        const mockDoc = {
            _id: "device-001",
            DeviceID: { SerialNumber: "ZTEGC1234567", ProductClass: "F670L" },
            "InternetGatewayDevice.DeviceInfo.SoftwareVersion": { _value: "V2.0.10" },
            lastInform: "2026-12-16T14:10:00.000Z",
        };

        const normalized = normalizeGenieAcsDevice(mockDoc);

        expect(normalized).toEqual(mockDoc);
    });
});
