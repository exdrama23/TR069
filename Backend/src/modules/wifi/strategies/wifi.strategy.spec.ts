import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { Tr181Strategy, Tr098Strategy } from "./wifi.strategy";
import { WifiStrategyFactory } from "./wifi-strategy.factory";

const tr181Device = {
    "Device.WiFi.Radio.1.Enable": { _value: true },
    "Device.WiFi.Radio.1.AutoChannelEnable": { _value: true },
    "Device.WiFi.Radio.1.OperatingChannelBandwidth": { _value: "20MHz" },
    "Device.WiFi.Radio.1.TransmitPower": { _value: 80 },
    "Device.WiFi.SSID.1.SSID": { _value: "Casa-2G" },
    "Device.WiFi.AccessPoint.1.SSIDAdvertisementEnabled": { _value: true },
    "Device.WiFi.AccessPoint.1.Security.ModeEnabled": { _value: "WPA2-Personal" },
    "Device.WiFi.Radio.2.Enable": { _value: true },
    "Device.WiFi.Radio.2.AutoChannelEnable": { _value: false },
    "Device.WiFi.Radio.2.Channel": { _value: 36 },
    "Device.WiFi.Radio.2.OperatingChannelBandwidth": { _value: "80MHz" },
    "Device.WiFi.Radio.2.TransmitPower": { _value: 100 },
    "Device.WiFi.SSID.2.SSID": { _value: "Casa-5G" },
    "Device.WiFi.AccessPoint.2.SSIDAdvertisementEnabled": { _value: true },
    "Device.WiFi.AccessPoint.2.Security.ModeEnabled": { _value: "WPA2-Personal" },
};

const tr098Device = {
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable": { _value: true },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.AutoChannelEnable": { _value: true },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID": { _value: "Legado-2G" },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.BeaconType": { _value: "WPA2" },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel": { _value: 36 },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID": { _value: "Legado-5G" },
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.BeaconType": { _value: "Basic" },
};

interface WifiBandResult {
    radioSettings: Record<string, unknown>;
    accessPointSettings: Record<string, unknown>;
}

function band(result: Record<string, unknown>, name: string): WifiBandResult {
    return result[name] as WifiBandResult;
}

describe("wifi.strategy", () => {
    it("should parse TR-181 device into both bands", () => {
        const result = new Tr181Strategy().parseDevice(tr181Device);

        expect(band(result, "2.4GHz").radioSettings).toMatchObject({ enable: true, bandwidth: "20MHz" });
        expect(band(result, "2.4GHz").accessPointSettings).toMatchObject({ ssid: "Casa-2G" });
        expect(band(result, "5GHz").radioSettings).toMatchObject({ channel: 36 });
        expect(band(result, "5GHz").accessPointSettings).toMatchObject({ ssid: "Casa-5G" });
    });

    it("should parse TR-098 device mapping band by channel", () => {
        const result = new Tr098Strategy().parseDevice(tr098Device);

        expect(band(result, "2.4GHz").accessPointSettings).toMatchObject({ ssid: "Legado-2G" });
        expect(band(result, "5GHz").accessPointSettings).toMatchObject({ ssid: "Legado-5G" });
    });

    it("should fallback TR-181 strategy to TR-098 payload", () => {
        const result = new Tr181Strategy().parseDevice(tr098Device);

        expect(band(result, "2.4GHz").accessPointSettings).toMatchObject({ ssid: "Legado-2G" });
    });

    it("should fallback TR-098 strategy to TR-181 payload", () => {
        const result = new Tr098Strategy().parseDevice(tr181Device);

        expect(band(result, "2.4GHz").accessPointSettings).toMatchObject({ ssid: "Casa-2G" });
    });

    it("should return empty for unknown payload", () => {
        expect(new Tr181Strategy().parseDevice({})).toEqual({});
        expect(new Tr098Strategy().parseDevice({})).toEqual({});
    });

    it("should map Basic beacon to open network", () => {
        const result = new Tr098Strategy().parseDevice(tr098Device);

        expect(band(result, "5GHz").accessPointSettings.securityMode).toBe("None");
        expect(band(result, "2.4GHz").accessPointSettings.securityMode).toBe("WPA2-Personal");
    });

    it("should build TR-181 radio parameters", () => {
        const params = new Tr181Strategy().buildRadioParameters({
            deviceId: "dev1",
            radioIndex: "1",
            band: "2.4GHz",
            enable: true,
            autoChannel: true,
            bandwidth: "20MHz",
            transmitPower: 80,
        });

        expect(params.map(p => p.name)).toContain("Device.WiFi.Radio.1.Enable");
    });

    it("should build TR-098 access point parameters", () => {
        const params = new Tr098Strategy().buildAccessPointParameters({
            deviceId: "dev1",
            apIndex: "1",
            ssid: "Legado",
            ssidAdvertisementEnabled: true,
            securityMode: "WPA2-Personal",
            password: "secret123",
        });

        expect(params.map(p => p.name)).toContain(
            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.KeyPassphrase",
        );
    });
});

describe("WifiStrategyFactory", () => {
    const factory = new WifiStrategyFactory(new Tr181Strategy(), new Tr098Strategy());

    it("should detect TR-181 by flat key", () => {
        expect(factory.detect(tr181Device).modelName).toBe("TR-181");
    });

    it("should detect TR-098 otherwise", () => {
        expect(factory.detect(tr098Device).modelName).toBe("TR-098");
        expect(factory.detect({}).modelName).toBe("TR-098");
    });

    it("should reject unknown model name", () => {
        expect(() => factory.getStrategy("TR-369" as "TR-181")).toThrow();
    });
});
