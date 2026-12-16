import http from "node:http";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const ACS_URL = process.env.ACS_URL || "http://172.28.10.10:7547/";
const CR_PORT = Number.parseInt(process.env.CR_PORT || "7547", 10);
const CPE_PROFILE = process.env.CPE_PROFILE || "zte-tr098";
const PERIODIC_INTERVAL_SEC = Number.parseInt(process.env.PERIODIC_INTERVAL_SEC || "30", 10);
const HOST_PATTERN = /^[a-zA-Z0-9.-]+$/;

function detectInterfaceInfo() {
    const interfaces = os.networkInterfaces();
    for (const [name, entries] of Object.entries(interfaces)) {
        if (name === "lo" || !entries) continue;
        for (const entry of entries) {
            if (entry.family === "IPv4" && !entry.internal) {
                return {
                    ip: entry.address,
                    mac: (entry.mac || "02:42:ac:1c:0a:0b").toUpperCase(),
                };
            }
        }
    }
    return { ip: "127.0.0.1", mac: "02:42:ac:1c:0a:0b" };
}

function xmlEscape(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function xmlUnescape(str) {
    return String(str)
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&");
}

function createEthernetPortLeaves(prefix, index, alias, speed, duplex, mac, rxBytes, txBytes, errors, drops) {
    return [
        [`${prefix}.${index}.Status`, "Up", "xsd:string", false],
        [`${prefix}.${index}.MaxBitRate`, speed, "xsd:string", true],
        [`${prefix}.${index}.Duplex`, duplex, "xsd:string", true],
        [`${prefix}.${index}.MACAddress`, mac, "xsd:string", false],
        [`${prefix}.${index}.Alias`, alias, "xsd:string", true],
        [`${prefix}.${index}.Stats.BytesReceived`, rxBytes, "xsd:unsignedInt", false],
        [`${prefix}.${index}.Stats.BytesSent`, txBytes, "xsd:unsignedInt", false],
        [`${prefix}.${index}.Stats.ErrorsReceived`, errors, "xsd:unsignedInt", false],
        [`${prefix}.${index}.Stats.ErrorsSent`, 0, "xsd:unsignedInt", false],
        [`${prefix}.${index}.Stats.DiscardPacketsReceived`, drops, "xsd:unsignedInt", false],
        [`${prefix}.${index}.Stats.DiscardPacketsSent`, 0, "xsd:unsignedInt", false],
    ];
}

function buildProfileState(profileName, netInfo) {
    const crUrl = `http://${netInfo.ip}:${CR_PORT}/cr`;
    const params = new Map();
    const setParam = (name, value, type = "xsd:string", writable = true) => {
        params.set(name, { value, type, writable });
    };

    if (profileName === "huawei-tr181") {
        const meta = {
            manufacturer: process.env.CPE_MANUFACTURER || "Huawei",
            oui: process.env.CPE_OUI || "00259E",
            productClass: process.env.CPE_PRODUCT_CLASS || "HG8245H",
            serialNumber: process.env.CPE_SERIAL || "HWTC98765432",
            isTr181: true,
        };

        const entries = [
            ["Device.RootDataModelVersion", "2.14", "xsd:string", false],
            ["Device.DeviceInfo.Manufacturer", meta.manufacturer, "xsd:string", false],
            ["Device.DeviceInfo.ManufacturerOUI", meta.oui, "xsd:string", false],
            ["Device.DeviceInfo.ModelName", meta.productClass, "xsd:string", false],
            ["Device.DeviceInfo.ProductClass", meta.productClass, "xsd:string", false],
            ["Device.DeviceInfo.SerialNumber", meta.serialNumber, "xsd:string", false],
            ["Device.DeviceInfo.HardwareVersion", "V5.0", "xsd:string", false],
            ["Device.DeviceInfo.SoftwareVersion", "V5.R019C10", "xsd:string", false],
            ["Device.DeviceInfo.ProvisioningCode", "ISP-TR181", "xsd:string", true],
            ["Device.DeviceInfo.UpTime", 0, "xsd:unsignedInt", false],
            ["Device.ManagementServer.URL", ACS_URL, "xsd:string", true],
            ["Device.ManagementServer.ConnectionRequestURL", crUrl, "xsd:string", false],
            ["Device.ManagementServer.PeriodicInformEnable", true, "xsd:boolean", true],
            ["Device.ManagementServer.PeriodicInformInterval", PERIODIC_INTERVAL_SEC, "xsd:unsignedInt", true],
            ["Device.ManagementServer.ParameterKey", "", "xsd:string", false],
            ["Device.IP.Interface.1.IPv4Address.1.IPAddress", netInfo.ip, "xsd:string", true],
            ["Device.PPP.Interface.1.IPCP.LocalIPAddress", netInfo.ip, "xsd:string", false],
            ["Device.PPP.Interface.1.Username", "maria.oliveira@provedor", "xsd:string", true],
            ["Device.DHCPv4.Server.Pool.1.IPRouters", "192.168.18.1", "xsd:string", true],
            ["Device.DHCPv4.Server.Pool.1.SubnetMask", "255.255.255.0", "xsd:string", true],
            ["Device.DHCPv4.Server.Pool.1.DNSServers", "192.168.18.1,1.1.1.1", "xsd:string", true],
            ["Device.X_HW_COM_PON.Power", "-20.8", "xsd:string", false],
            ["Device.Optical.SignalLevel", "-20.8", "xsd:string", false],
            ...createEthernetPortLeaves("Device.Ethernet.Interface", 1, "LAN 1", "1000", "Full", netInfo.mac, 1024000000, 512000000, 0, 0),
            ...createEthernetPortLeaves("Device.Ethernet.Interface", 2, "LAN 2", "1000", "Full", "AA:BB:CC:20:00:02", 512000000, 256000000, 0, 0),
            ...createEthernetPortLeaves("Device.Ethernet.Interface", 3, "LAN 3", "1000", "Full", "AA:BB:CC:20:00:03", 128000000, 64000000, 0, 0),
            ...createEthernetPortLeaves("Device.Ethernet.Interface", 4, "LAN 4", "100", "Half", "AA:BB:CC:20:00:04", 64000000, 32000000, 2, 1),
            ...createEthernetPortLeaves("Device.Ethernet.Link", 1, "WAN", "1000", "Full", netInfo.mac, 5000000000, 1000000000, 0, 0),
            ["Device.Hosts.Host.1.HostName", "notebook-maria", "xsd:string", false],
            ["Device.Hosts.Host.1.Alias", "Notebook Maria", "xsd:string", true],
            ["Device.Hosts.Host.1.IPAddress", "192.168.18.10", "xsd:string", false],
            ["Device.Hosts.Host.1.MACAddress", "B8:27:EB:11:22:33", "xsd:string", false],
            ["Device.Hosts.Host.1.InterfaceType", "802.11", "xsd:string", false],
            ["Device.Hosts.Host.1.Active", true, "xsd:boolean", false],
            ["Device.Hosts.Host.1.LeaseTimeRemaining", 3400, "xsd:unsignedInt", false],
            ["Device.Hosts.Host.2.HostName", "smart-tv-sala", "xsd:string", false],
            ["Device.Hosts.Host.2.Alias", "Smart TV", "xsd:string", true],
            ["Device.Hosts.Host.2.IPAddress", "192.168.18.15", "xsd:string", false],
            ["Device.Hosts.Host.2.MACAddress", "DC:A6:32:44:55:66", "xsd:string", false],
            ["Device.Hosts.Host.2.InterfaceType", "Ethernet", "xsd:string", false],
            ["Device.Hosts.Host.2.Active", true, "xsd:boolean", false],
            ["Device.Hosts.Host.2.LeaseTimeRemaining", 2800, "xsd:unsignedInt", false],
            ["Device.WiFi.Radio.1.Enable", true, "xsd:boolean", true],
            ["Device.WiFi.Radio.1.Status", "Up", "xsd:string", false],
            ["Device.WiFi.Radio.1.AutoChannelEnable", true, "xsd:boolean", true],
            ["Device.WiFi.Radio.1.Channel", 11, "xsd:unsignedInt", true],
            ["Device.WiFi.Radio.1.OperatingChannelBandwidth", "20MHz", "xsd:string", true],
            ["Device.WiFi.Radio.1.TransmitPower", 100, "xsd:unsignedInt", true],
            ["Device.WiFi.Radio.1.SupportedStandards", "b,g,n", "xsd:string", false],
            ["Device.WiFi.SSID.1.SSID", "HUAWEI_HG8245H_2G", "xsd:string", true],
            ["Device.WiFi.AccessPoint.1.SSIDAdvertisementEnabled", true, "xsd:boolean", true],
            ["Device.WiFi.AccessPoint.1.Security.ModeEnabled", "WPA2-Personal", "xsd:string", true],
            ["Device.WiFi.AccessPoint.1.Security.KeyPassphrase", "HuaweiLab2026", "xsd:string", true],
            ["Device.WiFi.AccessPoint.1.MUMIMOEnabled", false, "xsd:boolean", true],
            ["Device.WiFi.AccessPoint.1.IsolationEnable", false, "xsd:boolean", true],
            ["Device.WiFi.Radio.2.Enable", true, "xsd:boolean", true],
            ["Device.WiFi.Radio.2.Status", "Up", "xsd:string", false],
            ["Device.WiFi.Radio.2.AutoChannelEnable", true, "xsd:boolean", true],
            ["Device.WiFi.Radio.2.Channel", 44, "xsd:unsignedInt", true],
            ["Device.WiFi.Radio.2.OperatingChannelBandwidth", "80MHz", "xsd:string", true],
            ["Device.WiFi.Radio.2.TransmitPower", 100, "xsd:unsignedInt", true],
            ["Device.WiFi.Radio.2.SupportedStandards", "a,n,ac,ax", "xsd:string", false],
            ["Device.WiFi.SSID.2.SSID", "HUAWEI_HG8245H_5G", "xsd:string", true],
            ["Device.WiFi.AccessPoint.2.SSIDAdvertisementEnabled", true, "xsd:boolean", true],
            ["Device.WiFi.AccessPoint.2.Security.ModeEnabled", "WPA2/WPA3-Personal", "xsd:string", true],
            ["Device.WiFi.AccessPoint.2.Security.KeyPassphrase", "HuaweiLab2026", "xsd:string", true],
            ["Device.WiFi.AccessPoint.2.MUMIMOEnabled", true, "xsd:boolean", true],
            ["Device.WiFi.AccessPoint.2.IsolationEnable", false, "xsd:boolean", true],
            ["Device.IP.Diagnostics.IPPing.DiagnosticsState", "None", "xsd:string", true],
            ["Device.IP.Diagnostics.IPPing.Host", "", "xsd:string", true],
            ["Device.IP.Diagnostics.IPPing.NumberOfRepetitions", 4, "xsd:unsignedInt", true],
            ["Device.IP.Diagnostics.IPPing.Timeout", 1000, "xsd:unsignedInt", true],
            ["Device.IP.Diagnostics.IPPing.DataBlockSize", 64, "xsd:unsignedInt", true],
            ["Device.IP.Diagnostics.IPPing.SuccessCount", 0, "xsd:unsignedInt", false],
            ["Device.IP.Diagnostics.IPPing.FailureCount", 0, "xsd:unsignedInt", false],
            ["Device.IP.Diagnostics.IPPing.AverageResponseTime", 0, "xsd:unsignedInt", false],
            ["Device.IP.Diagnostics.IPPing.MinimumResponseTime", 0, "xsd:unsignedInt", false],
            ["Device.IP.Diagnostics.IPPing.MaximumResponseTime", 0, "xsd:unsignedInt", false],
            ["Device.IP.Diagnostics.TraceRoute.DiagnosticsState", "None", "xsd:string", true],
            ["Device.IP.Diagnostics.TraceRoute.Host", "", "xsd:string", true],
            ["Device.IP.Diagnostics.TraceRoute.MaxHopCount", 30, "xsd:unsignedInt", true],
            ["Device.IP.Diagnostics.TraceRoute.Timeout", 5000, "xsd:unsignedInt", true],
            ["Device.IP.Diagnostics.TraceRoute.ResponseTime", 0, "xsd:unsignedInt", false],
            ["Device.IP.Diagnostics.TraceRoute.RouteHopsNumberOfEntries", 0, "xsd:unsignedInt", false],
        ];
        for (const [k, v, t, w] of entries) setParam(k, v, t, w);

        return {
            meta,
            params,
            informPaths: [
                "Device.RootDataModelVersion",
                "Device.DeviceInfo.HardwareVersion",
                "Device.DeviceInfo.SoftwareVersion",
                "Device.DeviceInfo.ProvisioningCode",
                "Device.DeviceInfo.UpTime",
                "Device.ManagementServer.ConnectionRequestURL",
                "Device.ManagementServer.ParameterKey",
                "Device.IP.Interface.1.IPv4Address.1.IPAddress",
                "Device.PPP.Interface.1.IPCP.LocalIPAddress",
            ],
            pingPrefix: "Device.IP.Diagnostics.IPPing",
            tracePrefix: "Device.IP.Diagnostics.TraceRoute",
            uptimePath: "Device.DeviceInfo.UpTime",
            paramKeyPath: "Device.ManagementServer.ParameterKey",
        };
    }

    const meta = {
        manufacturer: process.env.CPE_MANUFACTURER || "ZTE",
        oui: process.env.CPE_OUI || "001E73",
        productClass: process.env.CPE_PRODUCT_CLASS || "F670L",
        serialNumber: process.env.CPE_SERIAL || "ZTEGC1234567",
        isTr181: false,
    };

    const entries = [
        ["InternetGatewayDevice.DeviceSummary", "InternetGatewayDevice:1.4[](Baseline:1,EthernetLAN:1,WiFiLAN:1)", "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.SpecVersion", "1.0", "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.Manufacturer", meta.manufacturer, "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.ManufacturerOUI", meta.oui, "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.ModelName", meta.productClass, "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.ProductClass", meta.productClass, "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.SerialNumber", meta.serialNumber, "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.HardwareVersion", "V2.0", "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.SoftwareVersion", "V2.0.10", "xsd:string", false],
        ["InternetGatewayDevice.DeviceInfo.ProvisioningCode", "ISP-TR098", "xsd:string", true],
        ["InternetGatewayDevice.DeviceInfo.UpTime", 0, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.ManagementServer.URL", ACS_URL, "xsd:string", true],
        ["InternetGatewayDevice.ManagementServer.ConnectionRequestURL", crUrl, "xsd:string", false],
        ["InternetGatewayDevice.ManagementServer.PeriodicInformEnable", true, "xsd:boolean", true],
        ["InternetGatewayDevice.ManagementServer.PeriodicInformInterval", PERIODIC_INTERVAL_SEC, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.ManagementServer.ParameterKey", "", "xsd:string", false],
        ["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress", netInfo.ip, "xsd:string", false],
        ["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username", "joao.silva@provedor", "xsd:string", true],
        ["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.DNSServers", "1.1.1.1,8.8.8.8", "xsd:string", true],
        ["InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress", netInfo.mac, "xsd:string", false],
        ...createEthernetPortLeaves("InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig", 1, "WAN", "1000", "Full", netInfo.mac, 5000000000, 1000000000, 0, 0),
        ...createEthernetPortLeaves("InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig", 1, "LAN 1", "1000", "Full", "AA:BB:CC:10:00:01", 1024000000, 512000000, 0, 2),
        ...createEthernetPortLeaves("InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig", 2, "LAN 2", "1000", "Full", "AA:BB:CC:10:00:02", 512000000, 256000000, 0, 0),
        ...createEthernetPortLeaves("InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig", 3, "LAN 3", "1000", "Full", "AA:BB:CC:10:00:03", 128000000, 64000000, 0, 0),
        ...createEthernetPortLeaves("InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig", 4, "LAN 4", "100", "Half", "AA:BB:CC:10:00:04", 64000000, 32000000, 5, 10),
        ["InternetGatewayDevice.X_ZTE-COM_PON.Power", "-19.4", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.IPInterface.1.IPInterfaceIPAddress", "192.168.1.1", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.IPRouters", "192.168.1.1", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.SubnetMask", "255.255.255.0", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.DNSServers", "192.168.1.1,8.8.8.8", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.1.HostName", "iphone-joao", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.1.Alias", "iPhone Joao", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.1.IPAddress", "192.168.1.10", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.1.MACAddress", "3C:22:FB:10:20:30", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.1.InterfaceType", "802.11", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.1.Active", true, "xsd:boolean", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.1.LeaseTimeRemaining", 3600, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.2.HostName", "desktop-escritorio", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.2.Alias", "Desktop", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.2.IPAddress", "192.168.1.25", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.2.MACAddress", "40:B0:76:55:66:77", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.2.InterfaceType", "Ethernet", "xsd:string", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.2.Active", true, "xsd:boolean", false],
        ["InternetGatewayDevice.LANDevice.1.Hosts.Host.2.LeaseTimeRemaining", 3200, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable", true, "xsd:boolean", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.AutoChannelEnable", false, "xsd:boolean", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel", 6, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID", "ZTE_F670L_2G", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSIDAdvertisementEnabled", true, "xsd:boolean", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.BeaconType", "WPA2", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.KeyPassphrase", "ZteLab2026", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable", true, "xsd:boolean", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.AutoChannelEnable", false, "xsd:boolean", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel", 36, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID", "ZTE_F670L_5G", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSIDAdvertisementEnabled", true, "xsd:boolean", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.BeaconType", "11i", "xsd:string", true],
        ["InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.KeyPassphrase", "ZteLab2026", "xsd:string", true],
        ["InternetGatewayDevice.IPPingDiagnostics.DiagnosticsState", "None", "xsd:string", true],
        ["InternetGatewayDevice.IPPingDiagnostics.Host", "", "xsd:string", true],
        ["InternetGatewayDevice.IPPingDiagnostics.NumberOfRepetitions", 4, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.IPPingDiagnostics.Timeout", 1000, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.IPPingDiagnostics.DataBlockSize", 64, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.IPPingDiagnostics.SuccessCount", 0, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.IPPingDiagnostics.FailureCount", 0, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.IPPingDiagnostics.AverageResponseTime", 0, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.IPPingDiagnostics.MinimumResponseTime", 0, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.IPPingDiagnostics.MaximumResponseTime", 0, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.TraceRouteDiagnostics.DiagnosticsState", "None", "xsd:string", true],
        ["InternetGatewayDevice.TraceRouteDiagnostics.Host", "", "xsd:string", true],
        ["InternetGatewayDevice.TraceRouteDiagnostics.MaxHopCount", 30, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.TraceRouteDiagnostics.Timeout", 5000, "xsd:unsignedInt", true],
        ["InternetGatewayDevice.TraceRouteDiagnostics.ResponseTime", 0, "xsd:unsignedInt", false],
        ["InternetGatewayDevice.TraceRouteDiagnostics.RouteHopsNumberOfEntries", 0, "xsd:unsignedInt", false],
    ];
    for (const [k, v, t, w] of entries) setParam(k, v, t, w);

    return {
        meta,
        params,
        informPaths: [
            "InternetGatewayDevice.DeviceSummary",
            "InternetGatewayDevice.DeviceInfo.SpecVersion",
            "InternetGatewayDevice.DeviceInfo.HardwareVersion",
            "InternetGatewayDevice.DeviceInfo.SoftwareVersion",
            "InternetGatewayDevice.DeviceInfo.ProvisioningCode",
            "InternetGatewayDevice.DeviceInfo.UpTime",
            "InternetGatewayDevice.ManagementServer.ConnectionRequestURL",
            "InternetGatewayDevice.ManagementServer.ParameterKey",
            "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress",
        ],
        pingPrefix: "InternetGatewayDevice.IPPingDiagnostics",
        tracePrefix: "InternetGatewayDevice.TraceRouteDiagnostics",
        uptimePath: "InternetGatewayDevice.DeviceInfo.UpTime",
        paramKeyPath: "InternetGatewayDevice.ManagementServer.ParameterKey",
    };
}

const netInfo = detectInterfaceInfo();
const state = buildProfileState(CPE_PROFILE, netInfo);
const startTimeMs = Date.now();
let sessionInProgress = false;
const pendingEvents = [];
let nextInstanceCounter = 10;

function updateDynamicUptime() {
    const upSeconds = Math.floor((Date.now() - startTimeMs) / 1000);
    const entry = state.params.get(state.uptimePath);
    if (entry) {
        entry.value = upSeconds;
    }
}

function buildSoapEnvelope(cwmpId, bodyXml) {
    const header = cwmpId
        ? `<soapenv:Header><cwmp:ID soapenv:mustUnderstand="1">${xmlEscape(cwmpId)}</cwmp:ID></soapenv:Header>`
        : "<soapenv:Header/>";
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cwmp="urn:dslforum-org:cwmp-1-0">',
        header,
        `<soapenv:Body>${bodyXml}</soapenv:Body>`,
        "</soapenv:Envelope>",
    ].join("");
}

function buildFaultResponse(cwmpId, code, message) {
    return buildSoapEnvelope(
        cwmpId,
        `<soapenv:Fault><faultcode>Client</faultcode><faultstring>CWMP fault</faultstring><detail><cwmp:Fault><FaultCode>${code}</FaultCode><FaultString>${xmlEscape(message)}</FaultString></cwmp:Fault></detail></soapenv:Fault>`,
    );
}

function buildInformXml(cwmpId, events) {
    updateDynamicUptime();
    const eventStructs = events
        .map(code => `<EventStruct><EventCode>${xmlEscape(code)}</EventCode><CommandKey/></EventStruct>`)
        .join("");

    const paramStructs = state.informPaths
        .map(path => {
            const p = state.params.get(path);
            if (!p) return "";
            return `<ParameterValueStruct><Name>${xmlEscape(path)}</Name><Value xsi:type="${p.type}">${xmlEscape(p.value)}</Value></ParameterValueStruct>`;
        })
        .filter(Boolean);

    return buildSoapEnvelope(
        cwmpId,
        `<cwmp:Inform>` +
            `<DeviceId>` +
            `<Manufacturer>${xmlEscape(state.meta.manufacturer)}</Manufacturer>` +
            `<OUI>${xmlEscape(state.meta.oui)}</OUI>` +
            `<ProductClass>${xmlEscape(state.meta.productClass)}</ProductClass>` +
            `<SerialNumber>${xmlEscape(state.meta.serialNumber)}</SerialNumber>` +
            `</DeviceId>` +
            `<Event soapenc:arrayType="cwmp:EventStruct[${events.length}]">${eventStructs}</Event>` +
            `<MaxEnvelopes>1</MaxEnvelopes>` +
            `<CurrentTime>${new Date().toISOString()}</CurrentTime>` +
            `<RetryCount>0</RetryCount>` +
            `<ParameterList soapenc:arrayType="cwmp:ParameterValueStruct[${paramStructs.length}]">${paramStructs.join("")}</ParameterList>` +
            `</cwmp:Inform>`,
    );
}

function collectKnownObjects() {
    const objects = new Set();
    for (const key of state.params.keys()) {
        const parts = key.split(".");
        let prefix = "";
        for (let i = 0; i < parts.length - 1; i++) {
            prefix = prefix ? `${prefix}.${parts[i]}` : parts[i];
            objects.add(`${prefix}.`);
        }
    }
    return objects;
}

function handleGetParameterNames(cwmpId, bodyXml) {
    const pathMatch = bodyXml.match(/<(?:[a-zA-Z0-9_-]+:)?ParameterPath[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?ParameterPath>/);
    const nextMatch = bodyXml.match(/<(?:[a-zA-Z0-9_-]+:)?NextLevel[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?NextLevel>/);
    const paramPath = pathMatch ? xmlUnescape(pathMatch[1].trim()) : "";
    const nextLevel = nextMatch ? nextMatch[1].trim() === "1" || nextMatch[1].trim().toLowerCase() === "true" : false;

    const knownObjects = collectKnownObjects();
    const results = [];

    if (paramPath && !paramPath.endsWith(".")) {
        const leaf = state.params.get(paramPath);
        if (!leaf) {
            return buildFaultResponse(cwmpId, 9005, "Invalid parameter name");
        }
        results.push({ name: paramPath, writable: leaf.writable });
    } else {
        if (paramPath && !knownObjects.has(paramPath)) {
            return buildFaultResponse(cwmpId, 9005, "Invalid parameter name");
        }
        if (nextLevel) {
            const seen = new Set();
            for (const obj of knownObjects) {
                if (!obj.startsWith(paramPath) || obj === paramPath) continue;
                const rest = obj.slice(paramPath.length);
                const firstDot = rest.indexOf(".");
                if (firstDot === rest.length - 1) {
                    if (!seen.has(obj)) {
                        seen.add(obj);
                        results.push({ name: obj, writable: false });
                    }
                }
            }
            for (const [key, entry] of state.params.entries()) {
                if (!key.startsWith(paramPath)) continue;
                const rest = key.slice(paramPath.length);
                if (!rest.includes(".")) {
                    results.push({ name: key, writable: entry.writable });
                }
            }
        } else {
            for (const obj of knownObjects) {
                if (!paramPath || obj.startsWith(paramPath)) {
                    results.push({ name: obj, writable: false });
                }
            }
            for (const [key, entry] of state.params.entries()) {
                if (!paramPath || key.startsWith(paramPath)) {
                    results.push({ name: key, writable: entry.writable });
                }
            }
        }
    }

    const items = results
        .map(item => `<ParameterInfoStruct><Name>${xmlEscape(item.name)}</Name><Writable>${item.writable ? 1 : 0}</Writable></ParameterInfoStruct>`)
        .join("");

    return buildSoapEnvelope(
        cwmpId,
        `<cwmp:GetParameterNamesResponse><ParameterList soapenc:arrayType="cwmp:ParameterInfoStruct[${results.length}]">${items}</ParameterList></cwmp:GetParameterNamesResponse>`,
    );
}

function handleGetParameterValues(cwmpId, bodyXml) {
    updateDynamicUptime();
    const requested = [];
    const nameRegex = /<(?:[a-zA-Z0-9_-]+:)?string[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?string>/g;
    let match;
    while ((match = nameRegex.exec(bodyXml)) !== null) {
        requested.push(xmlUnescape(match[1].trim()));
    }

    const values = [];
    const seen = new Set();

    for (const reqPath of requested) {
        if (!reqPath || reqPath.endsWith(".")) {
            let foundAny = false;
            for (const [key, entry] of state.params.entries()) {
                if (!reqPath || key.startsWith(reqPath)) {
                    foundAny = true;
                    if (!seen.has(key)) {
                        seen.add(key);
                        values.push({ name: key, ...entry });
                    }
                }
            }
            if (!foundAny) {
                return buildFaultResponse(cwmpId, 9005, `Invalid parameter path: ${reqPath}`);
            }
        } else {
            const entry = state.params.get(reqPath);
            if (!entry) {
                return buildFaultResponse(cwmpId, 9005, `Invalid parameter name: ${reqPath}`);
            }
            if (!seen.has(reqPath)) {
                seen.add(reqPath);
                values.push({ name: reqPath, ...entry });
            }
        }
    }

    const items = values
        .map(v => `<ParameterValueStruct><Name>${xmlEscape(v.name)}</Name><Value xsi:type="${v.type}">${xmlEscape(v.value)}</Value></ParameterValueStruct>`)
        .join("");

    return buildSoapEnvelope(
        cwmpId,
        `<cwmp:GetParameterValuesResponse><ParameterList soapenc:arrayType="cwmp:ParameterValueStruct[${values.length}]">${items}</ParameterList></cwmp:GetParameterValuesResponse>`,
    );
}

function coerceParamValue(type, rawVal) {
    if (type === "xsd:boolean") {
        return rawVal === "1" || rawVal.toLowerCase() === "true";
    }
    if (type === "xsd:unsignedInt" || type === "xsd:int") {
        const parsed = Number.parseInt(rawVal, 10);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    return rawVal;
}

async function runRealPingDiagnostic() {
    const prefix = state.pingPrefix;
    const host = String(state.params.get(`${prefix}.Host`)?.value || "").trim();
    const count = Math.min(10, Math.max(1, Number(state.params.get(`${prefix}.NumberOfRepetitions`)?.value || 4)));
    const timeoutMs = Number(state.params.get(`${prefix}.Timeout`)?.value || 1000);
    const timeoutSec = Math.min(10, Math.max(1, Math.ceil(timeoutMs / 1000)));
    const blockSize = Math.min(1400, Math.max(16, Number(state.params.get(`${prefix}.DataBlockSize`)?.value || 64)));
    const payloadBytes = Math.max(8, blockSize - 8);

    if (!host || !HOST_PATTERN.test(host)) {
        state.params.set(`${prefix}.DiagnosticsState`, { value: "Error_CannotResolveHostName", type: "xsd:string", writable: true });
        state.params.set(`${prefix}.SuccessCount`, { value: 0, type: "xsd:unsignedInt", writable: false });
        state.params.set(`${prefix}.FailureCount`, { value: count, type: "xsd:unsignedInt", writable: false });
        queueInform(["8 DIAGNOSTICS COMPLETE"]);
        return;
    }

    let stdout = "";
    try {
        const res = await execFileAsync(
            "ping",
            ["-c", String(count), "-W", String(timeoutSec), "-s", String(payloadBytes), host],
            { timeout: count * timeoutSec * 1000 + 5000 },
        );
        stdout = res.stdout;
    } catch (err) {
        stdout = err && typeof err === "object" && "stdout" in err ? String(err.stdout || "") : "";
    }

    const txMatch = stdout.match(/(\d+)\s+packets transmitted,\s+(\d+)\s+(?:packets\s+)?received/i);
    const successCount = txMatch ? Number.parseInt(txMatch[2], 10) : 0;
    const failureCount = Math.max(0, count - successCount);
    const rttMatch = stdout.match(/(?:rtt|round-trip)\s+min\/avg\/max(?:\/(?:mdev|stddev))?\s*=\s*([0-9.]+)\/([0-9.]+)\/([0-9.]+)/i);

    const minRtt = rttMatch ? Math.max(1, Math.round(Number.parseFloat(rttMatch[1]))) : 0;
    const avgRtt = rttMatch ? Math.max(1, Math.round(Number.parseFloat(rttMatch[2]))) : 0;
    const maxRtt = rttMatch ? Math.max(1, Math.round(Number.parseFloat(rttMatch[3]))) : 0;

    state.params.set(`${prefix}.DiagnosticsState`, { value: "Complete", type: "xsd:string", writable: true });
    state.params.set(`${prefix}.SuccessCount`, { value: successCount, type: "xsd:unsignedInt", writable: false });
    state.params.set(`${prefix}.FailureCount`, { value: failureCount, type: "xsd:unsignedInt", writable: false });
    state.params.set(`${prefix}.MinimumResponseTime`, { value: minRtt, type: "xsd:unsignedInt", writable: false });
    state.params.set(`${prefix}.AverageResponseTime`, { value: avgRtt, type: "xsd:unsignedInt", writable: false });
    state.params.set(`${prefix}.MaximumResponseTime`, { value: maxRtt, type: "xsd:unsignedInt", writable: false });

    queueInform(["8 DIAGNOSTICS COMPLETE"]);
}

async function runRealTracerouteDiagnostic() {
    const prefix = state.tracePrefix;
    const host = String(state.params.get(`${prefix}.Host`)?.value || "").trim();
    const maxHops = Math.min(30, Math.max(1, Number(state.params.get(`${prefix}.MaxHopCount`)?.value || 30)));
    const timeoutMs = Number(state.params.get(`${prefix}.Timeout`)?.value || 5000);
    const timeoutSec = Math.min(10, Math.max(1, Math.ceil(timeoutMs / 1000)));

    for (const key of [...state.params.keys()]) {
        if (key.startsWith(`${prefix}.RouteHops.`)) {
            state.params.delete(key);
        }
    }

    if (!host || !HOST_PATTERN.test(host)) {
        state.params.set(`${prefix}.DiagnosticsState`, { value: "Error_CannotResolveHostName", type: "xsd:string", writable: true });
        state.params.set(`${prefix}.RouteHopsNumberOfEntries`, { value: 0, type: "xsd:unsignedInt", writable: false });
        queueInform(["8 DIAGNOSTICS COMPLETE"]);
        return;
    }

    const startMs = Date.now();
    let stdout = "";
    try {
        const res = await execFileAsync(
            "traceroute",
            ["-n", "-q", "1", "-m", String(maxHops), "-w", String(timeoutSec), host],
            { timeout: 15000 },
        );
        stdout = res.stdout;
    } catch (err) {
        stdout = err && typeof err === "object" && "stdout" in err ? String(err.stdout || "") : "";
    }

    const elapsedMs = Math.max(1, Date.now() - startMs);
    const lines = stdout.split(/\r?\n/);
    let hopCount = 0;

    for (const line of lines) {
        const match = line.match(/^\s*(\d+)\s+(\S+)(?:\s+([0-9.]+)\s*ms)?/);
        if (!match) continue;
        hopCount += 1;
        const hopIdx = match[1];
        const hopHost = match[2] === "*" ? "*" : match[2];
        const rtt = match[3] ? Math.max(1, Math.round(Number.parseFloat(match[3]))) : 0;

        state.params.set(`${prefix}.RouteHops.${hopIdx}.HopNumber`, { value: Number(hopIdx), type: "xsd:unsignedInt", writable: false });
        state.params.set(`${prefix}.RouteHops.${hopIdx}.Host`, { value: hopHost, type: "xsd:string", writable: false });
        state.params.set(`${prefix}.RouteHops.${hopIdx}.HostAddress`, { value: hopHost, type: "xsd:string", writable: false });
        state.params.set(`${prefix}.RouteHops.${hopIdx}.Rtt`, { value: rtt, type: "xsd:unsignedInt", writable: false });
    }

    state.params.set(`${prefix}.DiagnosticsState`, { value: "Complete", type: "xsd:string", writable: true });
    state.params.set(`${prefix}.ResponseTime`, { value: elapsedMs, type: "xsd:unsignedInt", writable: false });
    state.params.set(`${prefix}.RouteHopsNumberOfEntries`, { value: hopCount, type: "xsd:unsignedInt", writable: false });

    queueInform(["8 DIAGNOSTICS COMPLETE"]);
}

function handleSetParameterValues(cwmpId, bodyXml) {
    const structRegex = /<(?:[a-zA-Z0-9_-]+:)?ParameterValueStruct[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?ParameterValueStruct>/g;
    const updates = [];
    let match;
    while ((match = structRegex.exec(bodyXml)) !== null) {
        const block = match[1];
        const nameMatch = block.match(/<(?:[a-zA-Z0-9_-]+:)?Name[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?Name>/);
        const valMatch = block.match(/<(?:[a-zA-Z0-9_-]+:)?Value[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?Value>/);
        if (!nameMatch) continue;
        const name = xmlUnescape(nameMatch[1].trim());
        const rawVal = valMatch ? xmlUnescape(valMatch[1]) : "";
        updates.push({ name, rawVal });
    }

    const keyMatch = bodyXml.match(/<(?:[a-zA-Z0-9_-]+:)?ParameterKey[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?ParameterKey>/);
    if (keyMatch) {
        const pk = state.params.get(state.paramKeyPath);
        if (pk) pk.value = xmlUnescape(keyMatch[1].trim());
    }

    let triggerPing = false;
    let triggerTrace = false;

    for (const { name, rawVal } of updates) {
        const existing = state.params.get(name);
        if (existing) {
            existing.value = coerceParamValue(existing.type, rawVal);
        } else {
            state.params.set(name, { value: rawVal, type: "xsd:string", writable: true });
        }
        if (name === `${state.pingPrefix}.DiagnosticsState` && rawVal === "Requested") {
            triggerPing = true;
        }
        if (name === `${state.tracePrefix}.DiagnosticsState` && rawVal === "Requested") {
            triggerTrace = true;
        }
    }

    if (triggerPing) {
        setTimeout(() => {
            runRealPingDiagnostic().catch(() => undefined);
        }, 150);
    }
    if (triggerTrace) {
        setTimeout(() => {
            runRealTracerouteDiagnostic().catch(() => undefined);
        }, 150);
    }

    return buildSoapEnvelope(cwmpId, "<cwmp:SetParameterValuesResponse><Status>0</Status></cwmp:SetParameterValuesResponse>");
}

function handleRpcRequest(xml) {
    const idMatch = xml.match(/<(?:[a-zA-Z0-9_-]+:)?ID[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?ID>/);
    const cwmpId = idMatch ? xmlUnescape(idMatch[1].trim()) : "";
    const bodyMatch = xml.match(/<(?:[a-zA-Z0-9_-]+:)?Body[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?Body>/);
    if (!bodyMatch) return { responseXml: null, postSessionAction: null };

    const bodyXml = bodyMatch[1];
    const opMatch = bodyXml.match(/<(?:[a-zA-Z0-9_-]+:)?([A-Za-z0-9_]+)(?:\s[^>]*)?>/);
    if (!opMatch) return { responseXml: null, postSessionAction: null };

    const method = opMatch[1];

    if (method === "GetParameterNames") {
        return { responseXml: handleGetParameterNames(cwmpId, bodyXml), postSessionAction: null };
    }
    if (method === "GetParameterValues") {
        return { responseXml: handleGetParameterValues(cwmpId, bodyXml), postSessionAction: null };
    }
    if (method === "SetParameterValues") {
        return { responseXml: handleSetParameterValues(cwmpId, bodyXml), postSessionAction: null };
    }
    if (method === "Reboot") {
        return {
            responseXml: buildSoapEnvelope(cwmpId, "<cwmp:RebootResponse/>"),
            postSessionAction: () => {
                setTimeout(() => queueInform(["1 BOOT"]), 1200);
            },
        };
    }
    if (method === "FactoryReset") {
        return {
            responseXml: buildSoapEnvelope(cwmpId, "<cwmp:FactoryResetResponse/>"),
            postSessionAction: () => {
                setTimeout(() => queueInform(["0 BOOTSTRAP", "1 BOOT"]), 1200);
            },
        };
    }
    if (method === "AddObject") {
        nextInstanceCounter += 1;
        return {
            responseXml: buildSoapEnvelope(
                cwmpId,
                `<cwmp:AddObjectResponse><InstanceNumber>${nextInstanceCounter}</InstanceNumber><Status>0</Status></cwmp:AddObjectResponse>`,
            ),
            postSessionAction: null,
        };
    }
    if (method === "DeleteObject") {
        return {
            responseXml: buildSoapEnvelope(cwmpId, "<cwmp:DeleteObjectResponse><Status>0</Status></cwmp:DeleteObjectResponse>"),
            postSessionAction: null,
        };
    }
    if (method === "Download") {
        const nowIso = new Date().toISOString();
        return {
            responseXml: buildSoapEnvelope(
                cwmpId,
                `<cwmp:DownloadResponse><Status>0</Status><StartTime>${nowIso}</StartTime><CompleteTime>${nowIso}</CompleteTime></cwmp:DownloadResponse>`,
            ),
            postSessionAction: () => {
                setTimeout(() => queueInform(["7 TRANSFER COMPLETE"]), 800);
            },
        };
    }
    if (method === "Upload") {
        const nowIso = new Date().toISOString();
        return {
            responseXml: buildSoapEnvelope(
                cwmpId,
                `<cwmp:UploadResponse><Status>0</Status><StartTime>${nowIso}</StartTime><CompleteTime>${nowIso}</CompleteTime></cwmp:UploadResponse>`,
            ),
            postSessionAction: null,
        };
    }

    return {
        responseXml: buildFaultResponse(cwmpId, 9000, `Unsupported RPC: ${method}`),
        postSessionAction: null,
    };
}

function postToAcs(body, cookieHeader, agent) {
    return new Promise((resolve, reject) => {
        const target = new URL(ACS_URL);
        const payload = body ? Buffer.from(body, "utf8") : Buffer.alloc(0);
        const headers = {
            "Content-Length": String(payload.length),
            SOAPAction: "",
        };
        if (payload.length > 0) {
            headers["Content-Type"] = 'text/xml; charset="utf-8"';
        }
        if (cookieHeader) {
            headers.Cookie = cookieHeader;
        }
        const req = http.request(
            {
                hostname: target.hostname,
                port: target.port || 7547,
                path: target.pathname || "/",
                method: "POST",
                headers,
                agent,
            },
            res => {
                const chunks = [];
                res.on("data", chunk => chunks.push(chunk));
                res.on("end", () => {
                    const rawCookies = res.headers["set-cookie"];
                    let nextCookie = cookieHeader;
                    if (Array.isArray(rawCookies) && rawCookies.length > 0) {
                        nextCookie = rawCookies.map(c => c.split(";")[0]).join("; ");
                    }
                    resolve({
                        statusCode: res.statusCode || 200,
                        cookie: nextCookie,
                        body: Buffer.concat(chunks).toString("utf8"),
                    });
                });
            },
        );
        req.on("error", reject);
        if (payload.length > 0) {
            req.write(payload);
        }
        req.end();
    });
}

async function runCwmpSession(events) {
    const agent = new http.Agent({ keepAlive: true });
    const postSessionActions = [];
    try {
        const informXml = buildInformXml(`inform-${Date.now()}`, events);
        let res = await postToAcs(informXml, "", agent);
        let cookie = res.cookie;
        let nextBody = "";

        for (let step = 0; step < 30; step++) {
            res = await postToAcs(nextBody, cookie, agent);
            cookie = res.cookie;
            if (res.statusCode === 204 || !res.body.trim()) {
                break;
            }
            const handled = handleRpcRequest(res.body);
            if (!handled.responseXml) {
                break;
            }
            if (handled.postSessionAction) {
                postSessionActions.push(handled.postSessionAction);
            }
            nextBody = handled.responseXml;
        }
    } finally {
        agent.destroy();
    }

    for (const action of postSessionActions) {
        action();
    }
}

async function processQueue() {
    if (sessionInProgress || pendingEvents.length === 0) return;
    sessionInProgress = true;
    try {
        while (pendingEvents.length > 0) {
            const batch = pendingEvents.splice(0, pendingEvents.length);
            const uniqueEvents = [...new Set(batch)];
            try {
                await runCwmpSession(uniqueEvents);
            } catch {
                await new Promise(r => setTimeout(r, 2000));
            }
        }
    } finally {
        sessionInProgress = false;
    }
}

function queueInform(events) {
    for (const ev of events) {
        if (!pendingEvents.includes(ev)) {
            pendingEvents.push(ev);
        }
    }
    processQueue().catch(() => undefined);
}

const crServer = http.createServer((req, res) => {
    if (req.url === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "ok", serial: state.meta.serialNumber, ip: netInfo.ip }));
        return;
    }
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("OK");
    queueInform(["6 CONNECTION REQUEST"]);
});

crServer.listen(CR_PORT, "0.0.0.0", () => {
    setTimeout(() => queueInform(["0 BOOTSTRAP", "1 BOOT"]), 2000);
    setInterval(() => queueInform(["2 PERIODIC"]), PERIODIC_INTERVAL_SEC * 1000);
});
