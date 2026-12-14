import "reflect-metadata";
import type { Request, Response } from "express";
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { qs } from "../../core/utils/query";
import { success } from "../../core/utils/response";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import type { GenieAcsDevice } from "./types/genie-acs-device.type";

interface DhcpPool {
    totalAddresses: number;
    usedAddresses: number;
    freeAddresses: number;
    subnetMask: string;
    gateway: string;
    dnsServers: string[];
}

interface ConnectedDevice {
    id: string;
    name: string;
    ipAddress: string;
    macAddress: string;
    connectionType: string;
    band: null;
    vendor: null;
    lastSeen: string;
    status: string;
}

interface DevicePort {
    id: string;
    name: string;
    type: "LAN" | "WAN";
    status: string;
    speed: string;
    duplex: string;
    macAddress: string | null;
    stats: {
        rxBytes: number;
        txBytes: number;
        errors: number;
        drops: number;
    };
}

interface GeniePortNode {
    Alias?: { _value?: string };
    Status?: { _value?: string };
    MaxBitRate?: { _value?: string | number };
    Duplex?: { _value?: string };
    MACAddress?: { _value?: string };
    Stats?: {
        BytesReceived?: { _value?: number };
        BytesSent?: { _value?: number };
        ErrorsReceived?: { _value?: number };
        ErrorsSent?: { _value?: number };
        DiscardPacketsReceived?: { _value?: number };
        DiscardPacketsSent?: { _value?: number };
    };
}

type GeniePortTable = Record<string, GeniePortNode | undefined>;

function parseDnsServers(device: GenieAcsDevice): string[] {
    const raw =
        device["Device.DHCPv4.Server.Pool.1.DNSServers"]?._value ||
        device["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.DNSServers"]?._value ||
        device["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.DNSServers"]?._value ||
        "";

    const parsed = raw
        .split(",")
        .map(item => item.trim())
        .filter(Boolean);

    return parsed.length > 0 ? parsed : ["8.8.8.8"];
}

function resolveLanIp(device: GenieAcsDevice): string {
    return (
        device["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.IPInterface.1.IPInterfaceIPAddress"]
            ?._value ||
        device["Device.IP.Interface.1.IPv4Address.1.IPAddress"]?._value ||
        "N/A"
    );
}

function resolveLanGateway(device: GenieAcsDevice, localIp: string): string {
    const configuredGateway =
        device["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.IPRouters"]?._value ||
        device["Device.DHCPv4.Server.Pool.1.IPRouters"]?._value;

    if (configuredGateway) {
        return configuredGateway.split(",")[0]?.trim() || configuredGateway;
    }

    if (localIp !== "N/A") {
        return localIp.replace(/\d+$/, "1");
    }

    return "192.168.1.1";
}

export class DiscoveryService {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getNetworkDevices(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID do dispositivo é obrigatório");

        const genieAdapter = container.resolve(GenieNbiAdapter);
        const devices = await genieAdapter.getDevices({ _id: id });
        if (!devices || devices.length === 0) {
            throw new NotFoundError("Dispositivo");
        }
        const device = devices[0]!;
        const serialNumber = device.DeviceID?.SerialNumber || id;

        const connectedDevices = await genieAdapter.getConnectedDevices(id);

        const hosts: {
            name: string;
            ipAddress: string;
            macAddress: string;
            interfaceType: string;
            active: boolean;
            leaseTime: number | null;
        }[] = [];
        const tr181Hosts = connectedDevices?.["Device.Hosts.Host"];
        const tr098Hosts = connectedDevices?.["InternetGatewayDevice.LANDevice.1.Hosts.Host"];
        const hostsPath = tr181Hosts || tr098Hosts;

        if (hostsPath) {
            Object.keys(hostsPath).forEach(key => {
                if (!isNaN(Number(key))) {
                    const host = hostsPath[key];
                    hosts.push({
                        name: host.HostName?._value || host.Alias?._value || "Desconhecido",
                        ipAddress: host.IPAddress?._value || "---",
                        macAddress: host.MACAddress?._value || "---",
                        interfaceType: host.InterfaceType?._value || "unknown",
                        active: host.Active?._value || false,
                        leaseTime: host.LeaseTimeRemaining?._value || null,
                    });
                }
            });
        }

        const localIp = resolveLanIp(device);
        const subnetMask =
            device["InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.SubnetMask"]?._value ||
            device["Device.DHCPv4.Server.Pool.1.SubnetMask"]?._value ||
            "255.255.255.0";

        const dhcpPool: DhcpPool = {
            totalAddresses: 254,
            usedAddresses: hosts.length,
            freeAddresses: Math.max(0, 254 - hosts.length),
            subnetMask,
            gateway: resolveLanGateway(device, localIp),
            dnsServers: parseDnsServers(device),
        };

        return success(res, {
            serialNumber,
            modelName: device.DeviceID?.ProductClass || "N/A",
            softwareVersion:
                device["InternetGatewayDevice.DeviceInfo.SoftwareVersion"]?._value ||
                device["Device.DeviceInfo.SoftwareVersion"]?._value ||
                "N/A",
            uptime:
                device["InternetGatewayDevice.DeviceInfo.UpTime"]?._value ||
                device["Device.DeviceInfo.UpTime"]?._value ||
                0,
            localIp,
            macAddress:
                device["InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress"]?._value ||
                device["Device.Ethernet.Interface.1.MACAddress"]?._value ||
                "N/A",
            dhcpPool,
            connectedHosts: hosts,
            totalHosts: hosts.length,
        });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getConnectedHosts(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID do dispositivo é obrigatório");

        const genieAdapter = container.resolve(GenieNbiAdapter);
        const device = await genieAdapter.getConnectedDevices(id);

        if (!device) {
            throw new NotFoundError("Dispositivo");
        }

        const connectedDevices: ConnectedDevice[] = [];
        const tr181Hosts = device["Device.Hosts.Host"];
        const tr098Hosts = device["InternetGatewayDevice.LANDevice.1.Hosts.Host"];

        const hostsPath = tr181Hosts || tr098Hosts;

        if (hostsPath) {
            Object.keys(hostsPath).forEach(key => {
                if (!isNaN(Number(key))) {
                    const host = hostsPath[key];
                    connectedDevices.push({
                        id: `${id}-host-${key}`,
                        name: host.HostName?._value || host.Alias?._value || "Desconhecido",
                        ipAddress: host.IPAddress?._value || "---",
                        macAddress: host.MACAddress?._value || "---",
                        connectionType: (host.InterfaceType?._value || "").toLowerCase().includes("wifi")
                            ? "wifi"
                            : "ethernet",
                        band: null,
                        vendor: null,
                        lastSeen: host.LastLeaseTime?._value || new Date().toISOString(),
                        status: host.Active?._value ? "online" : "offline",
                    });
                }
            });
        }

        return success(res, connectedDevices);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getDevicePorts(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID do dispositivo é obrigatório");

        const genieAdapter = container.resolve(GenieNbiAdapter);
        const device = await genieAdapter.getDevicePorts(id);

        if (!device) {
            throw new NotFoundError("Dispositivo");
        }

        const ports: DevicePort[] = [];

        const parsePorts = (source: GeniePortTable | undefined, prefix: string, type: "LAN" | "WAN") => {
            if (!source) return;
            Object.keys(source).forEach(key => {
                if (!isNaN(Number(key))) {
                    const port = source[key];
                    if (!port) return;
                    ports.push({
                        id: `${prefix}-${key}`,
                        name: port.Alias?._value || `${type} ${key}`,
                        type,
                        status: (port.Status?._value || "").toLowerCase() === "up" ? "online" : "offline",
                        speed: String(port.MaxBitRate?._value ?? "1000"),
                        duplex: port.Duplex?._value || "Full",
                        macAddress: port.MACAddress?._value || null,
                        stats: {
                            rxBytes: port.Stats?.BytesReceived?._value || 0,
                            txBytes: port.Stats?.BytesSent?._value || 0,
                            errors: (port.Stats?.ErrorsReceived?._value || 0) + (port.Stats?.ErrorsSent?._value || 0),
                            drops:
                                (port.Stats?.DiscardPacketsReceived?._value || 0) +
                                (port.Stats?.DiscardPacketsSent?._value || 0),
                        },
                    });
                }
            });
        };

        parsePorts(
            device["InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig"] ||
                device["Device.Ethernet.Interface"],
            "lan",
            "LAN",
        );
        parsePorts(
            device["InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig"] || device["Device.Ethernet.Link"],
            "wan",
            "WAN",
        );

        return success(res, ports);
    }
}
