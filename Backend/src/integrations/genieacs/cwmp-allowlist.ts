/**
 * Fonte única da allowlist de parâmetros CWMP.
 * Consumido por RpcService (e, futuramente, por qualquer construtor de tasks).
 */

export const BLOCKED_PREFIXES = [
    "Device.DeviceInfo.",
    "InternetGatewayDevice.DeviceInfo.",
    "Device.ManagementServer.",
    "InternetGatewayDevice.ManagementServer.",
    "Device.X_",
    "InternetGatewayDevice.X_",
    "Device.Users.",
    "InternetGatewayDevice.UserInterface.",
    "Device.Services.VoiceService.",
    "InternetGatewayDevice.Services.VoiceService.",
] as const;

export const VALID_WRITE_PREFIXES = [
    "Device.WiFi.",
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.",
    "Device.IP.Diagnostics.",
    "InternetGatewayDevice.IPPingDiagnostics.",
    "InternetGatewayDevice.TraceRouteDiagnostics.",
    "Device.Ethernet.",
    "InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.",
    "Device.Hosts.",
    "InternetGatewayDevice.LANDevice.1.Hosts.",
] as const;

export const ALLOWED_DOWNLOAD_FILE_TYPES = [
    "1 Firmware Upgrade Image",
    "3 Vendor Configuration File",
    "9 Vendor Log File",
] as const;

export const ALLOWED_UPLOAD_FILE_TYPES = ["1 Vendor Configuration File", "9 Vendor Log File"] as const;

export function isBlocked(path: string): boolean {
    return BLOCKED_PREFIXES.some(p => path.startsWith(p));
}

export function isAllowedWrite(path: string): boolean {
    return VALID_WRITE_PREFIXES.some(p => path.startsWith(p));
}

export function inferCWMPType(path: string, value: unknown): string {
    if (typeof value === "boolean") return "xsd:boolean";
    if (typeof value === "number") {
        // TransmitPower / Channel exigem unsignedInt no CWMP
        if (path.includes("TransmitPower") || path.includes("Channel")) return "xsd:unsignedInt";
        // fallback genérico para números — manter compat com RpcService/GenieAcsService (unsignedInt)
        return "xsd:unsignedInt";
    }
    return "xsd:string";
}
