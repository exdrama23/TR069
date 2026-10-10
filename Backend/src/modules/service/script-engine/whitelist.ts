const DEFAULT_PATH_PREFIXES: string[] = [
    "Device.WiFi.Radio.",
    "Device.WiFi.SSID.",
    "Device.WiFi.AccessPoint.",
    "Device.IP.Diagnostics.IPPing.",
    "Device.IP.Diagnostics.TraceRoute.",
    "Device.Ethernet.Interface.",
    "Device.Ethernet.Link.",
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.",
    "InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.",
    "InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.",
    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.",
    "InternetGatewayDevice.IPPingDiagnostics.",
    "InternetGatewayDevice.TraceRouteDiagnostics.",
];

export function isPathAllowed(fullPath: string, extraPrefixes: string[] = []): boolean {
    const allPrefixes = [...DEFAULT_PATH_PREFIXES, ...extraPrefixes];
    return allPrefixes.some(p => fullPath.startsWith(p));
}

export function getAllowedPrefixes(): string[] {
    return [...DEFAULT_PATH_PREFIXES];
}
