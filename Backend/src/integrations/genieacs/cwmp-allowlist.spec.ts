import { describe, expect, it } from "@jest/globals";
import {
    ALLOWED_DOWNLOAD_FILE_TYPES,
    ALLOWED_UPLOAD_FILE_TYPES,
    BLOCKED_PREFIXES,
    VALID_WRITE_PREFIXES,
    inferCWMPType,
    isAllowedWrite,
    isBlocked,
} from "./cwmp-allowlist";

describe("cwmp-allowlist", () => {
    describe("isBlocked", () => {
        it("bloqueia prefixos de DeviceInfo", () => {
            expect(isBlocked("Device.DeviceInfo.SerialNumber")).toBe(true);
            expect(isBlocked("InternetGatewayDevice.DeviceInfo.SerialNumber")).toBe(true);
        });

        it("bloqueia prefixos de ManagementServer", () => {
            expect(isBlocked("Device.ManagementServer.URL")).toBe(true);
            expect(isBlocked("InternetGatewayDevice.ManagementServer.URL")).toBe(true);
        });

        it("bloqueia parâmetros específicos de fabricante (Device.X_)", () => {
            expect(isBlocked("Device.X_ZTE-COM_PON.Power")).toBe(true);
            expect(isBlocked("InternetGatewayDevice.X_HW_COM_PON.Power")).toBe(true);
        });

        it("não bloqueia parâmetros de Wi-Fi", () => {
            expect(isBlocked("Device.WiFi.SSID.1.SSID")).toBe(false);
        });

        it("expõe a lista de prefixos bloqueados", () => {
            expect(BLOCKED_PREFIXES).toContain("Device.DeviceInfo.");
            expect(BLOCKED_PREFIXES).toContain("Device.ManagementServer.");
        });
    });

    describe("isAllowedWrite", () => {
        it("permite escrita em Device.WiFi", () => {
            expect(isAllowedWrite("Device.WiFi.AccessPoint.1.Security.KeyPassphrase")).toBe(true);
        });

        it("permite escrita em InternetGatewayDevice.LANDevice.1.WLANConfiguration", () => {
            expect(isAllowedWrite("InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID")).toBe(true);
        });

        it("rejeita prefixos fora da allowlist de escrita", () => {
            expect(isAllowedWrite("Device.LAN.SomeParam")).toBe(false);
            expect(isAllowedWrite("Device.Services.VoiceService.")).toBe(false);
        });

        it("expõe a lista de prefixos graváveis", () => {
            expect(VALID_WRITE_PREFIXES).toContain("Device.WiFi.");
            expect(VALID_WRITE_PREFIXES).toContain("InternetGatewayDevice.LANDevice.1.WLANConfiguration.");
        });
    });

    describe("inferCWMPType", () => {
        it("retorna xsd:boolean para boolean", () => {
            expect(inferCWMPType("Device.WiFi.Radio.1.Enable", true)).toBe("xsd:boolean");
        });

        it("retorna xsd:unsignedInt para number", () => {
            expect(inferCWMPType("Device.WiFi.Radio.1.Channel", 6)).toBe("xsd:unsignedInt");
            expect(inferCWMPType("Device.WiFi.Radio.1.TransmitPower", 20)).toBe("xsd:unsignedInt");
            expect(inferCWMPType("Device.IP.Diagnostics.IPPing.NumberOfRepetitions", 4)).toBe("xsd:unsignedInt");
        });

        it("retorna xsd:string para string", () => {
            expect(inferCWMPType("Device.WiFi.SSID.1.SSID", "MinhaRede")).toBe("xsd:string");
        });
    });

    describe("fileTypes permitidos", () => {
        it("permite os tipos de download esperados", () => {
            expect(ALLOWED_DOWNLOAD_FILE_TYPES).toContain("1 Firmware Upgrade Image");
            expect(ALLOWED_DOWNLOAD_FILE_TYPES).toContain("3 Vendor Configuration File");
            expect(ALLOWED_DOWNLOAD_FILE_TYPES).toContain("9 Vendor Log File");
        });

        it("permite os tipos de upload esperados", () => {
            expect(ALLOWED_UPLOAD_FILE_TYPES).toContain("1 Vendor Configuration File");
            expect(ALLOWED_UPLOAD_FILE_TYPES).toContain("9 Vendor Log File");
        });

        it("não inclui tipo de firmware no upload", () => {
            expect(ALLOWED_UPLOAD_FILE_TYPES).not.toContain("1 Firmware Upgrade Image");
        });
    });
});
