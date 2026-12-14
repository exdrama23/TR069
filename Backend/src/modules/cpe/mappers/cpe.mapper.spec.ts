import { describe, expect, it } from "@jest/globals";
import { fromGenieAcsDevice } from "./cpe.mapper";
import type { CpeMetrics, GenieAcsDevice } from "../types/genie-acs-device.type";

const baseMetrics: CpeMetrics = {
    status: "Online",
    latency: 10,
    packetLoss: 0,
    trafficRx: 100,
    trafficTx: 50,
    lastCheck: new Date(),
};

describe("cpe.mapper", () => {
    it("should map TR-069 device", () => {
        const device = {
            _id: "tr069-1",
            DeviceID: { SerialNumber: "SN123", ProductClass: "ZTEG-F670L" },
            "InternetGatewayDevice.DeviceInfo.HardwareVersion": { _value: "V9" },
            "InternetGatewayDevice.DeviceInfo.SoftwareVersion": { _value: "V9.0.1" },
            "InternetGatewayDevice.DeviceInfo.UpTime": { _value: 3600 },
            "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress": {
                _value: "10.0.0.2",
            },
            "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username": {
                _value: "user@isp",
            },
            "InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress": { _value: "AA:BB:CC:00:11:22" },
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID": { _value: "Casa-2G" },
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel": { _value: 6 },
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable": { _value: true },
        } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, -22, 5, 30);

        expect(result.serialNumber).toBe("SN123");
        expect(result.hardwareVersion).toBe("V9");
        expect(result.pppoeUser).toBe("user@isp");
        expect(result.wifi24.ssid).toBe("Casa-2G");
        expect(result.wifi24.channel).toBe(6);
    });

    it("should map TR-181 device", () => {
        const device = {
            _id: "tr181-1",
            DeviceID: { SerialNumber: "SN456", ProductClass: "AX1800" },
            "Device.DeviceInfo.HardwareVersion": { _value: "V2" },
            "Device.DeviceInfo.SoftwareVersion": { _value: "V2.1" },
            "Device.DeviceInfo.UpTime": { _value: 7200 },
            "Device.PPP.Interface.1.Username": { _value: "user2@isp" },
            "Device.Ethernet.Interface.1.MACAddress": { _value: "DD:EE:FF:33:44:55" },
            "Device.WiFi.SSID.1.SSID": { _value: "Casa-WiFi" },
            "Device.WiFi.SSID.2.SSID": { _value: "Casa-5G" },
        } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, -20, 10, 40);

        expect(result.hardwareVersion).toBe("V2");
        expect(result.pppoeUser).toBe("user2@isp");
        expect(result.wifi24.ssid).toBe("Casa-WiFi");
        expect(result.wifi5.ssid).toBe("Casa-5G");
    });

    it("should fallback when hardware version is missing", () => {
        const device = { _id: "no-hw", DeviceID: { SerialNumber: "SN789" } } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, 0, 0, 0);

        expect(result.hardwareVersion).toBe("N/A");
        expect(result.modelName).toBe("N/A");
    });

    it("should fallback when PPPoE is missing", () => {
        const device = { _id: "no-ppp", DeviceID: { SerialNumber: "SN000" } } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, 0, 0, 0);

        expect(result.pppoeUser).toBe("N/A");
    });

    it("should map WiFi 2.4GHz", () => {
        const device = {
            _id: "wifi24",
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID": { _value: "Rede2G" },
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel": { _value: 11 },
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable": { _value: true },
        } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, 0, 0, 0);

        expect(result.wifi24).toMatchObject({ ssid: "Rede2G", channel: 11, enabled: true });
    });

    it("should map WiFi 5GHz", () => {
        const device = {
            _id: "wifi5",
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID": { _value: "Rede5G" },
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel": { _value: 36 },
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable": { _value: false },
        } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, 0, 0, 0);

        expect(result.wifi5).toMatchObject({ ssid: "Rede5G", channel: 36, enabled: false });
    });

    it("should handle incomplete GenieACS response", () => {
        const device = { _id: "incomplete" } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, 0, 0, 0);

        expect(result.serialNumber).toBe("N/A");
        expect(result.softwareVersion).toBe("N/A");
        expect(result.macAddress).toBe("N/A");
        expect(result.ipAddress).toBe("N/A");
    });

    it("should extract TR-181 IP address without falling back to 127.0.0.1", () => {
        const device = {
            _id: "tr181-ip",
            "Device.IP.Interface.1.IPv4Address.1.IPAddress": { _value: "192.0.2.44" },
        } as unknown as GenieAcsDevice;

        const result = fromGenieAcsDevice(device, baseMetrics, -21, 5, 10);

        expect(result.ipAddress).toBe("192.0.2.44");
    });
});
