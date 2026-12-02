import "reflect-metadata";
import type { Request, Response } from "express";
import GenieAcsService from "../../integrations/genieacs/genieacs.service";
import { qs } from "../../core/utils/query";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";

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

export class DiscoveryService {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getNetworkDevices(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) return res.status(400).json({ error: "Device ID is required" });

        const devices = await GenieAcsService.getDevices({ _id: id });
        if (!devices || devices.length === 0) {
            return res.status(404).json({ error: "Device not found" });
        }
        const device = devices[0]!;
        const serialNumber = device.DeviceID?.SerialNumber || id;

        const connectedDevices = await GenieAcsService.getConnectedDevices(id);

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

        const dhcpPool: DhcpPool = {
            totalAddresses: 254,
            usedAddresses: hosts.length,
            freeAddresses: Math.max(0, 254 - hosts.length),
            subnetMask: "255.255.255.0",
            gateway:
                device[
                    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress"
                ]?._value?.replace(/\d+$/, "1") || "192.168.1.1",
            dnsServers: [
                (
                    device as unknown as Record<string, { _value?: string } | undefined>
                )["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.DNSServers"]?._value ||
                    "8.8.8.8",
            ],
        };

        res.json({
            serialNumber,
            modelName: device.DeviceID?.ProductClass || "N/A",
            softwareVersion: device["InternetGatewayDevice.DeviceInfo.SoftwareVersion"]?._value || "N/A",
            uptime: device["InternetGatewayDevice.DeviceInfo.UpTime"]?._value || 0,
            localIp:
                device["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress"]
                    ?._value || "N/A",
            macAddress:
                device["InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress"]?._value || "N/A",
            dhcpPool,
            connectedHosts: hosts,
            totalHosts: hosts.length,
        });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getConnectedHosts(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) return res.status(400).json({ error: "Device ID is required" });
        const device = await GenieAcsService.getConnectedDevices(id);

        if (!device) {
            return res.status(404).json({ error: "Device not found" });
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

        res.json(connectedDevices);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getDevicePorts(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) return res.status(400).json({ error: "ID do dispositivo é obrigatório" });
        const device = await GenieAcsService.getDevicePorts(id);

        if (!device) {
            return res.status(404).json({ error: "Dispositivo não encontrado" });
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

        res.json(ports);
    }
}
