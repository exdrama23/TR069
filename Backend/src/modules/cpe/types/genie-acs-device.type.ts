import { z } from "zod";

export interface GenieAcsDevice {
    _id: string;
    DeviceID?: {
        SerialNumber?: string;
        ProductClass?: string;
        Manufacturer?: string;
        OUI?: string;
    };
    Device?: Record<string, unknown>;
    "InternetGatewayDevice.DeviceInfo.HardwareVersion"?: { _value?: string };
    "Device.DeviceInfo.HardwareVersion"?: { _value?: string };
    "InternetGatewayDevice.DeviceInfo.SoftwareVersion"?: { _value?: string };
    "Device.DeviceInfo.SoftwareVersion"?: { _value?: string };
    "InternetGatewayDevice.DeviceInfo.UpTime"?: { _value?: number };
    "Device.DeviceInfo.UpTime"?: { _value?: number };
    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress"?: {
        _value?: string;
    };
    "Device.IP.Interface.1.IPv4Address.1.IPAddress"?: { _value?: string };
    "Device.PPP.Interface.1.IPCP.LocalIPAddress"?: { _value?: string };
    "InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.IPInterface.1.IPInterfaceIPAddress"?: {
        _value?: string;
    };
    "InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.IPRouters"?: { _value?: string };
    "InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.SubnetMask"?: { _value?: string };
    "InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.DNSServers"?: { _value?: string };
    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.DNSServers"?: { _value?: string };
    "Device.DHCPv4.Server.Pool.1.IPRouters"?: { _value?: string };
    "Device.DHCPv4.Server.Pool.1.SubnetMask"?: { _value?: string };
    "Device.DHCPv4.Server.Pool.1.DNSServers"?: { _value?: string };
    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username"?: { _value?: string };
    "Device.PPP.Interface.1.Username"?: { _value?: string };
    "InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress"?: { _value?: string };
    "Device.Ethernet.Interface.1.MACAddress"?: { _value?: string };
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID"?: { _value?: string };
    "Device.WiFi.SSID.1.SSID"?: { _value?: string };
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel"?: { _value?: number };
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable"?: { _value?: boolean };
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID"?: { _value?: string };
    "Device.WiFi.SSID.2.SSID"?: { _value?: string };
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel"?: { _value?: number };
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable"?: { _value?: boolean };
    lastInform?: string;
}

export interface CpeMetrics {
    status: string;
    latency: number;
    packetLoss: number;
    trafficRx: number;
    trafficTx: number;
    lastCheck: Date | string;
}

const GenieAcsDeviceSchema = z
    .object({
        _id: z.string(),
        DeviceID: z
            .object({
                SerialNumber: z.string().optional(),
                ProductClass: z.string().optional(),
            })
            .optional(),
    })
    .catchall(z.unknown());

export function parseGenieAcsDevice(input: unknown): GenieAcsDevice {
    return GenieAcsDeviceSchema.parse(input) as GenieAcsDevice;
}
