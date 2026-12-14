import { CpeEntity, CreateCpeInput } from "../entities/cpe.entity";
import { ICpeModel } from "../models/cpe.model";
import { CpeMetrics, GenieAcsDevice, parseGenieAcsDevice } from "../types/genie-acs-device.type";

const DEFAULT_STRING = "N/A";
const DEFAULT_NUMBER = 0;
const DEFAULT_BOOLEAN = false;

function getValue<T>(device: GenieAcsDevice, ...paths: string[]): T | undefined {
    for (const path of paths) {
        const value = device[path as keyof GenieAcsDevice];
        if (value && typeof value === "object" && "_value" in value) {
            return (value as { _value: T })._value;
        }
    }
    return undefined;
}

function getHardwareVersion(device: GenieAcsDevice): string {
    return (
        getValue<string>(
            device,
            "InternetGatewayDevice.DeviceInfo.HardwareVersion",
            "Device.DeviceInfo.HardwareVersion",
        ) ?? DEFAULT_STRING
    );
}

function getSoftwareVersion(device: GenieAcsDevice): string {
    return (
        getValue<string>(
            device,
            "InternetGatewayDevice.DeviceInfo.SoftwareVersion",
            "Device.DeviceInfo.SoftwareVersion",
        ) ?? DEFAULT_STRING
    );
}

function getUptime(device: GenieAcsDevice): number {
    return (
        getValue<number>(device, "InternetGatewayDevice.DeviceInfo.UpTime", "Device.DeviceInfo.UpTime") ??
        DEFAULT_NUMBER
    );
}

function getIpAddress(device: GenieAcsDevice): string {
    return (
        getValue<string>(
            device,
            "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress",
            "Device.PPP.Interface.1.IPCP.LocalIPAddress",
            "Device.IP.Interface.1.IPv4Address.1.IPAddress",
        ) ?? DEFAULT_STRING
    );
}

function getPppoeUser(device: GenieAcsDevice): string {
    return (
        getValue<string>(
            device,
            "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username",
            "Device.PPP.Interface.1.Username",
        ) ?? DEFAULT_STRING
    );
}

function getMacAddress(device: GenieAcsDevice): string {
    return (
        getValue<string>(
            device,
            "InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress",
            "Device.Ethernet.Interface.1.MACAddress",
        ) ?? DEFAULT_STRING
    );
}

interface WifiBand {
    ssid: string;
    channel: number;
    clients: number;
    enabled: boolean;
}

function getWifi24(device: GenieAcsDevice): WifiBand {
    return {
        ssid:
            getValue<string>(
                device,
                "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID",
                "Device.WiFi.SSID.1.SSID",
            ) ?? DEFAULT_STRING,
        channel:
            getValue<number>(device, "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel") ?? DEFAULT_NUMBER,
        clients: DEFAULT_NUMBER,
        enabled:
            getValue<boolean>(device, "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable") ??
            DEFAULT_BOOLEAN,
    };
}

function getWifi5(device: GenieAcsDevice): WifiBand {
    return {
        ssid:
            getValue<string>(
                device,
                "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID",
                "Device.WiFi.SSID.2.SSID",
            ) ?? DEFAULT_STRING,
        channel:
            getValue<number>(device, "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel") ?? DEFAULT_NUMBER,
        clients: DEFAULT_NUMBER,
        enabled:
            getValue<boolean>(device, "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable") ??
            DEFAULT_BOOLEAN,
    };
}

export function fromDocument(doc: ICpeModel): CpeEntity {
    return {
        id: doc._id?.toString() ?? "",
        serialNumber: doc.serialNumber,
        modelName: doc.modelName,
        productClass: doc.modelName,
        hardwareVersion: DEFAULT_STRING,
        softwareVersion: DEFAULT_STRING,
        status: doc.status,
        ipAddress: doc.ipAddress ?? DEFAULT_STRING,
        pppoeUser: doc.pppoeUser ?? DEFAULT_STRING,
        macAddress: DEFAULT_STRING,
        uptime: DEFAULT_NUMBER,
        lastInform: doc.createdAt?.toISOString() ?? new Date().toISOString(),
        opticalSignal: DEFAULT_NUMBER,
        cpuUsage: DEFAULT_NUMBER,
        memUsage: DEFAULT_NUMBER,
        latency: DEFAULT_NUMBER,
        packetLoss: DEFAULT_NUMBER,
        trafficRx: DEFAULT_NUMBER,
        trafficTx: DEFAULT_NUMBER,
        genieAcsId: doc.genieAcsId ?? null,
        wifi24: { ssid: DEFAULT_STRING, channel: DEFAULT_NUMBER, clients: DEFAULT_NUMBER, enabled: DEFAULT_BOOLEAN },
        wifi5: { ssid: DEFAULT_STRING, channel: DEFAULT_NUMBER, clients: DEFAULT_NUMBER, enabled: DEFAULT_BOOLEAN },
    };
}

export function fromGenieAcsDevice(
    input: GenieAcsDevice,
    metrics: CpeMetrics,
    opticalSignal: number,
    cpuUsage: number,
    memUsage: number,
): CpeEntity {
    const device = parseGenieAcsDevice(input);
    const productClass = device.DeviceID?.ProductClass ?? DEFAULT_STRING;

    return {
        id: device._id,
        serialNumber: device.DeviceID?.SerialNumber ?? DEFAULT_STRING,
        modelName: productClass,
        productClass,
        hardwareVersion: getHardwareVersion(device),
        softwareVersion: getSoftwareVersion(device),
        status: metrics.status as CpeEntity["status"],
        ipAddress: getIpAddress(device),
        pppoeUser: getPppoeUser(device),
        macAddress: getMacAddress(device),
        uptime: getUptime(device),
        lastInform: device.lastInform ?? new Date().toISOString(),
        opticalSignal,
        cpuUsage,
        memUsage,
        latency: metrics.latency,
        packetLoss: metrics.packetLoss,
        trafficRx: metrics.trafficRx,
        trafficTx: metrics.trafficTx,
        genieAcsId: device._id ?? null,
        wifi24: getWifi24(device),
        wifi5: getWifi5(device),
    };
}

export type { CpeMetrics, GenieAcsDevice };
export type { CreateCpeInput };
