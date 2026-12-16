import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const UCI_BIN = "/sbin/uci";
const CR_PORT = Number.parseInt(process.env.CR_PORT || "7547", 10);
const HOST_PATTERN = /^[a-zA-Z0-9.-]+$/;

function uciGet(key, fallback = "") {
    try {
        return execFileSync(UCI_BIN, ["get", key], { encoding: "utf8" }).trim();
    } catch {
        return fallback;
    }
}

function uciSet(key, value) {
    execFileSync(UCI_BIN, ["set", `${key}=${value}`], { encoding: "utf8" });
}

function uciCommit(pkg) {
    execFileSync(UCI_BIN, ["commit", pkg], { encoding: "utf8" });
}

function readOpenWrtVersion() {
    try {
        const ver = fs.readFileSync("/etc/openwrt_version", "utf8").trim();
        return ver ? `OpenWrt ${ver}` : "OpenWrt x86-64";
    } catch {
        return "OpenWrt x86-64";
    }
}

function readLinuxUptimeSeconds() {
    try {
        const raw = fs.readFileSync("/proc/uptime", "utf8").trim().split(/\s+/)[0];
        const parsed = Number.parseFloat(raw || "0");
        return Number.isFinite(parsed) ? Math.floor(parsed) : 0;
    } catch {
        return Math.floor(process.uptime());
    }
}

function detectInterfaceInfo() {
    const interfaces = os.networkInterfaces();
    for (const [name, entries] of Object.entries(interfaces)) {
        if (name === "lo" || !entries) continue;
        for (const entry of entries) {
            if (entry.family === "IPv4" && !entry.internal) {
                return {
                    ip: entry.address,
                    mac: (entry.mac || "02:00:00:10:00:20").toUpperCase(),
                };
            }
        }
    }
    return { ip: "127.0.0.1", mac: "02:00:00:10:00:20" };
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

function mapHtmodeToBandwidth(htmode) {
    if (htmode === "HT40") return "40MHz";
    if (htmode === "VHT80" || htmode === "HE80") return "80MHz";
    if (htmode === "VHT160" || htmode === "HE160") return "160MHz";
    return "20MHz";
}

function mapBandwidthToHtmode(bandwidth) {
    if (bandwidth === "40MHz") return "HT40";
    if (bandwidth === "80MHz") return "VHT80";
    if (bandwidth === "160MHz") return "VHT160";
    return "HT20";
}

function mapEncryptionToSecurity(enc) {
    if (enc === "none") return "None";
    if (enc === "sae-mixed" || enc === "sae") return "WPA2/WPA3-Personal";
    return "WPA2-Personal";
}

function mapSecurityToEncryption(mode) {
    if (mode === "None") return "none";
    if (mode === "WPA2/WPA3-Personal" || mode === "WPA3-Personal") return "sae-mixed";
    return "psk2";
}

const ACS_URL = process.env.ACS_URL || uciGet("cwmp.acs.url", "http://172.28.10.10:7547/");
const PERIODIC_INTERVAL_SEC = Number.parseInt(
    process.env.PERIODIC_INTERVAL_SEC || uciGet("cwmp.acs.periodic_inform_interval", "30"),
    10,
);
const netInfo = detectInterfaceInfo();
const LAN_IP = process.env.CPE_LAN_IP || netInfo.ip;
const CR_URL = process.env.CPE_CR_URL || `http://${LAN_IP}:${CR_PORT}/cr`;
const LAN_GATEWAY = process.env.LAN_GATEWAY || "";
const meta = {
    manufacturer: process.env.CPE_MANUFACTURER || uciGet("cwmp.acs.manufacturer", "OpenWrt"),
    oui: process.env.CPE_OUI || uciGet("cwmp.acs.oui", "020000"),
    productClass: process.env.CPE_PRODUCT_CLASS || uciGet("cwmp.acs.product_class", "OpenWrt-x86-64"),
    serialNumber: process.env.CPE_SERIAL || uciGet("cwmp.acs.serial_number", "OPENWRT00001"),
};

const params = new Map();
let sessionInProgress = false;
const pendingEvents = [];
let nextInstanceCounter = 10;

function setLeaf(name, value, type = "xsd:string", writable = true) {
    params.set(name, { value, type, writable });
}

function createEthernetPortLeaves(prefix, index, alias, speed, duplex, mac, rxBytes, txBytes) {
    setLeaf(`${prefix}.${index}.Status`, "Up", "xsd:string", false);
    setLeaf(`${prefix}.${index}.MaxBitRate`, speed, "xsd:string", true);
    setLeaf(`${prefix}.${index}.Duplex`, duplex, "xsd:string", true);
    setLeaf(`${prefix}.${index}.MACAddress`, mac, "xsd:string", false);
    setLeaf(`${prefix}.${index}.Alias`, alias, "xsd:string", true);
    setLeaf(`${prefix}.${index}.Stats.BytesReceived`, rxBytes, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.${index}.Stats.BytesSent`, txBytes, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.${index}.Stats.ErrorsReceived`, 0, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.${index}.Stats.ErrorsSent`, 0, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.${index}.Stats.DiscardPacketsReceived`, 0, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.${index}.Stats.DiscardPacketsSent`, 0, "xsd:unsignedInt", false);
}

function initParams() {
    const crUrl = CR_URL;
    setLeaf("Device.RootDataModelVersion", "2.14", "xsd:string", false);
    setLeaf("Device.DeviceInfo.Manufacturer", meta.manufacturer, "xsd:string", false);
    setLeaf("Device.DeviceInfo.ManufacturerOUI", meta.oui, "xsd:string", false);
    setLeaf("Device.DeviceInfo.ModelName", meta.productClass, "xsd:string", false);
    setLeaf("Device.DeviceInfo.ProductClass", meta.productClass, "xsd:string", false);
    setLeaf("Device.DeviceInfo.SerialNumber", meta.serialNumber, "xsd:string", false);
    setLeaf("Device.DeviceInfo.HardwareVersion", "x86-64-VM", "xsd:string", false);
    setLeaf("Device.DeviceInfo.SoftwareVersion", readOpenWrtVersion(), "xsd:string", false);
    setLeaf("Device.DeviceInfo.ProvisioningCode", "OPENWRT-LAB", "xsd:string", true);
    setLeaf("Device.DeviceInfo.UpTime", readLinuxUptimeSeconds(), "xsd:unsignedInt", false);
    setLeaf("Device.ManagementServer.URL", ACS_URL, "xsd:string", true);
    setLeaf("Device.ManagementServer.ConnectionRequestURL", crUrl, "xsd:string", false);
    setLeaf("Device.ManagementServer.PeriodicInformEnable", true, "xsd:boolean", true);
    setLeaf("Device.ManagementServer.PeriodicInformInterval", PERIODIC_INTERVAL_SEC, "xsd:unsignedInt", true);
    setLeaf("Device.ManagementServer.ParameterKey", "", "xsd:string", false);
    setLeaf("Device.IP.Interface.1.IPv4Address.1.IPAddress", LAN_IP, "xsd:string", true);
    setLeaf("Device.PPP.Interface.1.IPCP.LocalIPAddress", LAN_IP, "xsd:string", false);
    setLeaf("Device.PPP.Interface.1.Username", "openwrt.router@provedor", "xsd:string", true);
    setLeaf("Device.Optical.SignalLevel", "-18.2", "xsd:string", false);
    createEthernetPortLeaves("Device.Ethernet.Interface", 1, "LAN 1", "1000", "Full", netInfo.mac, 2048000000, 1024000000);
    createEthernetPortLeaves("Device.Ethernet.Interface", 2, "LAN 2", "1000", "Full", "02:00:00:10:00:22", 512000000, 256000000);
    createEthernetPortLeaves("Device.Ethernet.Link", 1, "WAN", "1000", "Full", netInfo.mac, 8192000000, 4096000000);
    const lanHost = LAN_GATEWAY
        ? { hostName: "lan-gateway", alias: "Gateway da LAN real", ip: LAN_GATEWAY, mac: "00:00:00:00:00:00" }
        : { hostName: "openwrt-lan-client", alias: "Estacao OpenWrt", ip: "192.168.88.50", mac: "02:42:AC:1C:0A:50" };
    setLeaf("Device.Hosts.Host.1.HostName", lanHost.hostName, "xsd:string", false);
    setLeaf("Device.Hosts.Host.1.Alias", lanHost.alias, "xsd:string", true);
    setLeaf("Device.Hosts.Host.1.IPAddress", lanHost.ip, "xsd:string", false);
    setLeaf("Device.Hosts.Host.1.MACAddress", lanHost.mac, "xsd:string", false);
    setLeaf("Device.Hosts.Host.1.InterfaceType", "Ethernet", "xsd:string", false);
    setLeaf("Device.Hosts.Host.1.Active", true, "xsd:boolean", false);
    setLeaf("Device.Hosts.Host.1.LeaseTimeRemaining", 3500, "xsd:unsignedInt", false);
    setLeaf("Device.IP.Diagnostics.IPPing.DiagnosticsState", "None", "xsd:string", true);
    setLeaf("Device.IP.Diagnostics.IPPing.Host", "", "xsd:string", true);
    setLeaf("Device.IP.Diagnostics.IPPing.NumberOfRepetitions", 4, "xsd:unsignedInt", true);
    setLeaf("Device.IP.Diagnostics.IPPing.Timeout", 1000, "xsd:unsignedInt", true);
    setLeaf("Device.IP.Diagnostics.IPPing.DataBlockSize", 64, "xsd:unsignedInt", true);
    setLeaf("Device.IP.Diagnostics.IPPing.SuccessCount", 0, "xsd:unsignedInt", false);
    setLeaf("Device.IP.Diagnostics.IPPing.FailureCount", 0, "xsd:unsignedInt", false);
    setLeaf("Device.IP.Diagnostics.IPPing.AverageResponseTime", 0, "xsd:unsignedInt", false);
    setLeaf("Device.IP.Diagnostics.IPPing.MinimumResponseTime", 0, "xsd:unsignedInt", false);
    setLeaf("Device.IP.Diagnostics.IPPing.MaximumResponseTime", 0, "xsd:unsignedInt", false);
    setLeaf("Device.IP.Diagnostics.TraceRoute.DiagnosticsState", "None", "xsd:string", true);
    setLeaf("Device.IP.Diagnostics.TraceRoute.Host", "", "xsd:string", true);
    setLeaf("Device.IP.Diagnostics.TraceRoute.MaxHopCount", 30, "xsd:unsignedInt", true);
    setLeaf("Device.IP.Diagnostics.TraceRoute.Timeout", 5000, "xsd:unsignedInt", true);
    setLeaf("Device.IP.Diagnostics.TraceRoute.ResponseTime", 0, "xsd:unsignedInt", false);
    setLeaf("Device.IP.Diagnostics.TraceRoute.RouteHopsNumberOfEntries", 0, "xsd:unsignedInt", false);
    syncFromUci();
}

function syncFromUci() {
    setLeaf("Device.DeviceInfo.UpTime", readLinuxUptimeSeconds(), "xsd:unsignedInt", false);
    setLeaf("Device.DHCPv4.Server.Pool.1.IPRouters", LAN_GATEWAY || uciGet("network.lan.ipaddr", "192.168.88.1"), "xsd:string", true);
    setLeaf("Device.DHCPv4.Server.Pool.1.SubnetMask", uciGet("network.lan.netmask", "255.255.255.0"), "xsd:string", true);
    const dnsList = uciGet("network.lan.dns", "192.168.88.1 1.1.1.1").split(/\s+/).filter(Boolean).join(",");
    setLeaf("Device.DHCPv4.Server.Pool.1.DNSServers", dnsList || "192.168.88.1,1.1.1.1", "xsd:string", true);

    const radios = [
        { cwmpIdx: "1", uciRadio: "radio0", uciIface: "wifinet0", standards: "b,g,n" },
        { cwmpIdx: "2", uciRadio: "radio1", uciIface: "wifinet1", standards: "a,n,ac,ax" },
    ];

    for (const r of radios) {
        const disabled = uciGet(`wireless.${r.uciRadio}.disabled`, "0") === "1";
        const channelRaw = uciGet(`wireless.${r.uciRadio}.channel`, r.cwmpIdx === "1" ? "6" : "36");
        const autoChannel = channelRaw === "auto";
        const channelNum = autoChannel ? (r.cwmpIdx === "1" ? 6 : 36) : Number.parseInt(channelRaw, 10) || 6;
        const htmode = uciGet(`wireless.${r.uciRadio}.htmode`, r.cwmpIdx === "1" ? "HT20" : "VHT80");
        const txpowerDbm = Number.parseInt(uciGet(`wireless.${r.uciRadio}.txpower`, "20"), 10) || 20;
        const txPowerPct = Math.min(100, Math.max(10, txpowerDbm * 5));

        setLeaf(`Device.WiFi.Radio.${r.cwmpIdx}.Enable`, !disabled, "xsd:boolean", true);
        setLeaf(`Device.WiFi.Radio.${r.cwmpIdx}.Status`, disabled ? "Down" : "Up", "xsd:string", false);
        setLeaf(`Device.WiFi.Radio.${r.cwmpIdx}.AutoChannelEnable`, autoChannel, "xsd:boolean", true);
        setLeaf(`Device.WiFi.Radio.${r.cwmpIdx}.Channel`, channelNum, "xsd:unsignedInt", true);
        setLeaf(`Device.WiFi.Radio.${r.cwmpIdx}.OperatingChannelBandwidth`, mapHtmodeToBandwidth(htmode), "xsd:string", true);
        setLeaf(`Device.WiFi.Radio.${r.cwmpIdx}.TransmitPower`, txPowerPct, "xsd:unsignedInt", true);
        setLeaf(`Device.WiFi.Radio.${r.cwmpIdx}.SupportedStandards`, r.standards, "xsd:string", false);

        const ssid = uciGet(`wireless.${r.uciIface}.ssid`, `OpenWrt_CPE_${r.cwmpIdx}`);
        const hidden = uciGet(`wireless.${r.uciIface}.hidden`, "0") === "1";
        const enc = uciGet(`wireless.${r.uciIface}.encryption`, "psk2");
        const key = uciGet(`wireless.${r.uciIface}.key`, "OpenWrtLab2026");
        const isolate = uciGet(`wireless.${r.uciIface}.isolate`, "0") === "1";

        setLeaf(`Device.WiFi.SSID.${r.cwmpIdx}.SSID`, ssid, "xsd:string", true);
        setLeaf(`Device.WiFi.AccessPoint.${r.cwmpIdx}.SSIDAdvertisementEnabled`, !hidden, "xsd:boolean", true);
        setLeaf(`Device.WiFi.AccessPoint.${r.cwmpIdx}.Security.ModeEnabled`, mapEncryptionToSecurity(enc), "xsd:string", true);
        setLeaf(`Device.WiFi.AccessPoint.${r.cwmpIdx}.Security.KeyPassphrase`, key, "xsd:string", true);
        setLeaf(`Device.WiFi.AccessPoint.${r.cwmpIdx}.MUMIMOEnabled`, r.cwmpIdx === "2", "xsd:boolean", true);
        setLeaf(`Device.WiFi.AccessPoint.${r.cwmpIdx}.IsolationEnable`, isolate, "xsd:boolean", true);
    }
}

function applyUciUpdates(updates) {
    const dirtyPackages = new Set();
    const mapRadio = { "1": { radio: "radio0", iface: "wifinet0" }, "2": { radio: "radio1", iface: "wifinet1" } };

    for (const { name, rawVal } of updates) {
        const radioMatch = name.match(/^Device\.WiFi\.Radio\.(\d+)\.(.+)$/);
        if (radioMatch && mapRadio[radioMatch[1]]) {
            const target = mapRadio[radioMatch[1]].radio;
            const field = radioMatch[2];
            if (field === "Enable") {
                const enabled = rawVal === "1" || rawVal.toLowerCase() === "true";
                uciSet(`wireless.${target}.disabled`, enabled ? "0" : "1");
                dirtyPackages.add("wireless");
            } else if (field === "AutoChannelEnable") {
                const auto = rawVal === "1" || rawVal.toLowerCase() === "true";
                if (auto) uciSet(`wireless.${target}.channel`, "auto");
                dirtyPackages.add("wireless");
            } else if (field === "Channel") {
                uciSet(`wireless.${target}.channel`, String(Number.parseInt(rawVal, 10) || 6));
                dirtyPackages.add("wireless");
            } else if (field === "OperatingChannelBandwidth") {
                uciSet(`wireless.${target}.htmode`, mapBandwidthToHtmode(rawVal));
                dirtyPackages.add("wireless");
            } else if (field === "TransmitPower") {
                const pct = Number.parseInt(rawVal, 10) || 100;
                uciSet(`wireless.${target}.txpower`, String(Math.max(1, Math.round(pct / 5))));
                dirtyPackages.add("wireless");
            }
        }

        const ssidMatch = name.match(/^Device\.WiFi\.SSID\.(\d+)\.SSID$/);
        if (ssidMatch && mapRadio[ssidMatch[1]]) {
            uciSet(`wireless.${mapRadio[ssidMatch[1]].iface}.ssid`, rawVal);
            dirtyPackages.add("wireless");
        }

        const apMatch = name.match(/^Device\.WiFi\.AccessPoint\.(\d+)\.(.+)$/);
        if (apMatch && mapRadio[apMatch[1]]) {
            const target = mapRadio[apMatch[1]].iface;
            const field = apMatch[2];
            if (field === "SSIDAdvertisementEnabled") {
                const visible = rawVal === "1" || rawVal.toLowerCase() === "true";
                uciSet(`wireless.${target}.hidden`, visible ? "0" : "1");
                dirtyPackages.add("wireless");
            } else if (field === "Security.ModeEnabled") {
                uciSet(`wireless.${target}.encryption`, mapSecurityToEncryption(rawVal));
                dirtyPackages.add("wireless");
            } else if (field === "Security.KeyPassphrase") {
                uciSet(`wireless.${target}.key`, rawVal);
                dirtyPackages.add("wireless");
            } else if (field === "IsolationEnable") {
                const iso = rawVal === "1" || rawVal.toLowerCase() === "true";
                uciSet(`wireless.${target}.isolate`, iso ? "1" : "0");
                dirtyPackages.add("wireless");
            }
        }

        if (name === "Device.DHCPv4.Server.Pool.1.IPRouters") {
            uciSet("network.lan.ipaddr", rawVal);
            dirtyPackages.add("network");
        } else if (name === "Device.DHCPv4.Server.Pool.1.SubnetMask") {
            uciSet("network.lan.netmask", rawVal);
            dirtyPackages.add("network");
        } else if (name === "Device.ManagementServer.PeriodicInformInterval") {
            uciSet("cwmp.acs.periodic_inform_interval", rawVal);
            dirtyPackages.add("cwmp");
        }
    }

    for (const pkg of dirtyPackages) {
        uciCommit(pkg);
    }
    syncFromUci();
}

const INFORM_PATHS = [
    "Device.RootDataModelVersion",
    "Device.DeviceInfo.HardwareVersion",
    "Device.DeviceInfo.SoftwareVersion",
    "Device.DeviceInfo.ProvisioningCode",
    "Device.DeviceInfo.UpTime",
    "Device.ManagementServer.ConnectionRequestURL",
    "Device.ManagementServer.ParameterKey",
    "Device.IP.Interface.1.IPv4Address.1.IPAddress",
    "Device.PPP.Interface.1.IPCP.LocalIPAddress",
    "Device.Hosts.Host.1.HostName",
    "Device.Hosts.Host.1.Alias",
    "Device.Hosts.Host.1.IPAddress",
    "Device.Hosts.Host.1.Active",
    "Device.DHCPv4.Server.Pool.1.IPRouters",
    "Device.DHCPv4.Server.Pool.1.SubnetMask",
    "Device.DHCPv4.Server.Pool.1.DNSServers",
];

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
    syncFromUci();
    const eventStructs = events
        .map(code => `<EventStruct><EventCode>${xmlEscape(code)}</EventCode><CommandKey/></EventStruct>`)
        .join("");

    const paramStructs = INFORM_PATHS
        .map(path => {
            const p = params.get(path);
            if (!p) return "";
            return `<ParameterValueStruct><Name>${xmlEscape(path)}</Name><Value xsi:type="${p.type}">${xmlEscape(p.value)}</Value></ParameterValueStruct>`;
        })
        .filter(Boolean);

    return buildSoapEnvelope(
        cwmpId,
        `<cwmp:Inform>` +
            `<DeviceId>` +
            `<Manufacturer>${xmlEscape(meta.manufacturer)}</Manufacturer>` +
            `<OUI>${xmlEscape(meta.oui)}</OUI>` +
            `<ProductClass>${xmlEscape(meta.productClass)}</ProductClass>` +
            `<SerialNumber>${xmlEscape(meta.serialNumber)}</SerialNumber>` +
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
    for (const key of params.keys()) {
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
        const leaf = params.get(paramPath);
        if (!leaf) return buildFaultResponse(cwmpId, 9005, "Invalid parameter name");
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
                if (rest.indexOf(".") === rest.length - 1 && !seen.has(obj)) {
                    seen.add(obj);
                    results.push({ name: obj, writable: false });
                }
            }
            for (const [key, entry] of params.entries()) {
                if (!key.startsWith(paramPath)) continue;
                if (!key.slice(paramPath.length).includes(".")) {
                    results.push({ name: key, writable: entry.writable });
                }
            }
        } else {
            for (const obj of knownObjects) {
                if (!paramPath || obj.startsWith(paramPath)) {
                    results.push({ name: obj, writable: false });
                }
            }
            for (const [key, entry] of params.entries()) {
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
    syncFromUci();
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
            for (const [key, entry] of params.entries()) {
                if (!reqPath || key.startsWith(reqPath)) {
                    foundAny = true;
                    if (!seen.has(key)) {
                        seen.add(key);
                        values.push({ name: key, ...entry });
                    }
                }
            }
            if (!foundAny) return buildFaultResponse(cwmpId, 9005, `Invalid parameter path: ${reqPath}`);
        } else {
            const entry = params.get(reqPath);
            if (!entry) return buildFaultResponse(cwmpId, 9005, `Invalid parameter name: ${reqPath}`);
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
    if (type === "xsd:boolean") return rawVal === "1" || rawVal.toLowerCase() === "true";
    if (type === "xsd:unsignedInt" || type === "xsd:int") {
        const parsed = Number.parseInt(rawVal, 10);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    return rawVal;
}

async function runRealPingDiagnostic() {
    const prefix = "Device.IP.Diagnostics.IPPing";
    const host = String(params.get(`${prefix}.Host`)?.value || "").trim();
    const count = Math.min(10, Math.max(1, Number(params.get(`${prefix}.NumberOfRepetitions`)?.value || 4)));
    const timeoutMs = Number(params.get(`${prefix}.Timeout`)?.value || 1000);
    const timeoutSec = Math.min(10, Math.max(1, Math.ceil(timeoutMs / 1000)));
    const blockSize = Math.min(1400, Math.max(16, Number(params.get(`${prefix}.DataBlockSize`)?.value || 64)));
    const payloadBytes = Math.max(8, blockSize - 8);

    if (!host || !HOST_PATTERN.test(host)) {
        setLeaf(`${prefix}.DiagnosticsState`, "Error_CannotResolveHostName", "xsd:string", true);
        setLeaf(`${prefix}.SuccessCount`, 0, "xsd:unsignedInt", false);
        setLeaf(`${prefix}.FailureCount`, count, "xsd:unsignedInt", false);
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

    setLeaf(`${prefix}.DiagnosticsState`, "Complete", "xsd:string", true);
    setLeaf(`${prefix}.SuccessCount`, successCount, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.FailureCount`, failureCount, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.MinimumResponseTime`, rttMatch ? Math.max(1, Math.round(Number.parseFloat(rttMatch[1]))) : 0, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.AverageResponseTime`, rttMatch ? Math.max(1, Math.round(Number.parseFloat(rttMatch[2]))) : 0, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.MaximumResponseTime`, rttMatch ? Math.max(1, Math.round(Number.parseFloat(rttMatch[3]))) : 0, "xsd:unsignedInt", false);

    queueInform(["8 DIAGNOSTICS COMPLETE"]);
}

async function runRealTracerouteDiagnostic() {
    const prefix = "Device.IP.Diagnostics.TraceRoute";
    const host = String(params.get(`${prefix}.Host`)?.value || "").trim();
    const maxHops = Math.min(30, Math.max(1, Number(params.get(`${prefix}.MaxHopCount`)?.value || 30)));
    const timeoutMs = Number(params.get(`${prefix}.Timeout`)?.value || 5000);
    const timeoutSec = Math.min(10, Math.max(1, Math.ceil(timeoutMs / 1000)));

    for (const key of [...params.keys()]) {
        if (key.startsWith(`${prefix}.RouteHops.`)) {
            params.delete(key);
        }
    }

    if (!host || !HOST_PATTERN.test(host)) {
        setLeaf(`${prefix}.DiagnosticsState`, "Error_CannotResolveHostName", "xsd:string", true);
        setLeaf(`${prefix}.RouteHopsNumberOfEntries`, 0, "xsd:unsignedInt", false);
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

        setLeaf(`${prefix}.RouteHops.${hopIdx}.HopNumber`, Number(hopIdx), "xsd:unsignedInt", false);
        setLeaf(`${prefix}.RouteHops.${hopIdx}.Host`, hopHost, "xsd:string", false);
        setLeaf(`${prefix}.RouteHops.${hopIdx}.HostAddress`, hopHost, "xsd:string", false);
        setLeaf(`${prefix}.RouteHops.${hopIdx}.Rtt`, rtt, "xsd:unsignedInt", false);
    }

    setLeaf(`${prefix}.DiagnosticsState`, "Complete", "xsd:string", true);
    setLeaf(`${prefix}.ResponseTime`, elapsedMs, "xsd:unsignedInt", false);
    setLeaf(`${prefix}.RouteHopsNumberOfEntries`, hopCount, "xsd:unsignedInt", false);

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
        updates.push({
            name: xmlUnescape(nameMatch[1].trim()),
            rawVal: valMatch ? xmlUnescape(valMatch[1]) : "",
        });
    }

    const keyMatch = bodyXml.match(/<(?:[a-zA-Z0-9_-]+:)?ParameterKey[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?ParameterKey>/);
    if (keyMatch) {
        setLeaf("Device.ManagementServer.ParameterKey", xmlUnescape(keyMatch[1].trim()), "xsd:string", false);
    }

    let triggerPing = false;
    let triggerTrace = false;

    for (const { name, rawVal } of updates) {
        const existing = params.get(name);
        if (existing) {
            existing.value = coerceParamValue(existing.type, rawVal);
        } else {
            setLeaf(name, rawVal, "xsd:string", true);
        }
        if (name === "Device.IP.Diagnostics.IPPing.DiagnosticsState" && rawVal === "Requested") {
            triggerPing = true;
        }
        if (name === "Device.IP.Diagnostics.TraceRoute.DiagnosticsState" && rawVal === "Requested") {
            triggerTrace = true;
        }
    }

    applyUciUpdates(updates);

    if (triggerPing) {
        setTimeout(() => runRealPingDiagnostic().catch(() => undefined), 150);
    }
    if (triggerTrace) {
        setTimeout(() => runRealTracerouteDiagnostic().catch(() => undefined), 150);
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

    if (method === "GetParameterNames") return { responseXml: handleGetParameterNames(cwmpId, bodyXml), postSessionAction: null };
    if (method === "GetParameterValues") return { responseXml: handleGetParameterValues(cwmpId, bodyXml), postSessionAction: null };
    if (method === "SetParameterValues") return { responseXml: handleSetParameterValues(cwmpId, bodyXml), postSessionAction: null };
    if (method === "Reboot") {
        return {
            responseXml: buildSoapEnvelope(cwmpId, "<cwmp:RebootResponse/>"),
            postSessionAction: () => setTimeout(() => queueInform(["1 BOOT"]), 1200),
        };
    }
    if (method === "FactoryReset") {
        return {
            responseXml: buildSoapEnvelope(cwmpId, "<cwmp:FactoryResetResponse/>"),
            postSessionAction: () => setTimeout(() => queueInform(["0 BOOTSTRAP", "1 BOOT"]), 1200),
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
            postSessionAction: () => setTimeout(() => queueInform(["7 TRANSFER COMPLETE"]), 800),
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
        if (payload.length > 0) headers["Content-Type"] = 'text/xml; charset="utf-8"';
        if (cookieHeader) headers.Cookie = cookieHeader;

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
        if (payload.length > 0) req.write(payload);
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
            if (res.statusCode === 204 || !res.body.trim()) break;
            const handled = handleRpcRequest(res.body);
            if (!handled.responseXml) break;
            if (handled.postSessionAction) postSessionActions.push(handled.postSessionAction);
            nextBody = handled.responseXml;
        }
    } finally {
        agent.destroy();
    }

    for (const action of postSessionActions) action();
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
        if (!pendingEvents.includes(ev)) pendingEvents.push(ev);
    }
    processQueue().catch(() => undefined);
}

initParams();

const crServer = http.createServer((req, res) => {
    if (req.url === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
            JSON.stringify({
                status: "ok",
                serial: meta.serialNumber,
                ip: LAN_IP,
                gateway: LAN_GATEWAY || null,
                os: readOpenWrtVersion(),
            }),
        );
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
