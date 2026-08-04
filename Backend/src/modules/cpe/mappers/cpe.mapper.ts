import { CpeEntity, CreateCpeInput } from '../entities/cpe.entity';
import { ICpeModel } from '../models/cpe.model';

interface GenieAcsDevice {
  _id: string;
  DeviceID?: {
    SerialNumber?: string;
    ProductClass?: string;
  };
  'InternetGatewayDevice.DeviceInfo.HardwareVersion'?: { _value?: string };
  'Device.DeviceInfo.HardwareVersion'?: { _value?: string };
  'InternetGatewayDevice.DeviceInfo.SoftwareVersion'?: { _value?: string };
  'Device.DeviceInfo.SoftwareVersion'?: { _value?: string };
  'InternetGatewayDevice.DeviceInfo.UpTime'?: { _value?: number };
  'Device.DeviceInfo.UpTime'?: { _value?: number };
  'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress'?: { _value?: string };
  'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username'?: { _value?: string };
  'Device.PPP.Interface.1.Username'?: { _value?: string };
  'InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress'?: { _value?: string };
  'Device.Ethernet.Interface.1.MACAddress'?: { _value?: string };
  'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID'?: { _value?: string };
  'Device.WiFi.SSID.1.SSID'?: { _value?: string };
  'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel'?: { _value?: number };
  'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable'?: { _value?: boolean };
  'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID'?: { _value?: string };
  'Device.WiFi.SSID.2.SSID'?: { _value?: string };
  'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel'?: { _value?: number };
  'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable'?: { _value?: boolean };
  lastInform?: string;
}

export function fromDocument(doc: ICpeModel): CpeEntity {
  return {
    id: doc._id?.toString() ?? '',
    serialNumber: doc.serialNumber,
    modelName: doc.modelName,
    productClass: doc.modelName,
    hardwareVersion: 'N/A',
    softwareVersion: 'N/A',
    status: doc.status,
    ipAddress: doc.ipAddress ?? 'N/A',
    pppoeUser: doc.pppoeUser ?? 'N/A',
    macAddress: 'N/A',
    uptime: 0,
    lastInform: doc.createdAt?.toISOString() ?? new Date().toISOString(),
    opticalSignal: 0,
    cpuUsage: 0,
    memUsage: 0,
    latency: 0,
    packetLoss: 0,
    trafficRx: 0,
    trafficTx: 0,
    genieAcsId: doc.genieAcsId ?? null,
    wifi24: { ssid: 'N/A', channel: 0, clients: 0, enabled: false },
    wifi5: { ssid: 'N/A', channel: 0, clients: 0, enabled: false },
  };
}

export function fromGenieAcsDevice(device: GenieAcsDevice, metrics: {
  status: string;
  latency: number;
  packetLoss: number;
  trafficRx: number;
  trafficTx: number;
  lastCheck: Date | string;
}, opticalSignal: number, cpuUsage: number, memUsage: number): CpeEntity {
  const ip = device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress']?._value ?? '127.0.0.1';
  return {
    id: device._id,
    serialNumber: device.DeviceID?.SerialNumber ?? 'N/A',
    modelName: device.DeviceID?.ProductClass ?? 'F670L',
    productClass: device.DeviceID?.ProductClass ?? 'F670L',
    hardwareVersion: device['InternetGatewayDevice.DeviceInfo.HardwareVersion']?._value ??
      device['Device.DeviceInfo.HardwareVersion']?._value ?? 'V1.0',
    softwareVersion: device['InternetGatewayDevice.DeviceInfo.SoftwareVersion']?._value ??
      device['Device.DeviceInfo.SoftwareVersion']?._value ?? 'N/A',
    status: metrics.status as CpeEntity['status'],
    ipAddress: ip,
    pppoeUser: device['InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username']?._value ??
      device['Device.PPP.Interface.1.Username']?._value ?? 'N/A',
    macAddress: device['InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress']?._value ??
      device['Device.Ethernet.Interface.1.MACAddress']?._value ?? 'N/A',
    uptime: device['InternetGatewayDevice.DeviceInfo.UpTime']?._value ??
      device['Device.DeviceInfo.UpTime']?._value ?? 0,
    lastInform: device.lastInform ?? new Date().toISOString(),
    opticalSignal,
    cpuUsage,
    memUsage,
    latency: metrics.latency,
    packetLoss: metrics.packetLoss,
    trafficRx: metrics.trafficRx,
    trafficTx: metrics.trafficTx,
    genieAcsId: device._id ?? null,
    wifi24: {
      ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID']?._value ??
        device['Device.WiFi.SSID.1.SSID']?._value ?? 'N/A',
      channel: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel']?._value ?? 0,
      clients: 0,
      enabled: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable']?._value ?? false,
    },
    wifi5: {
      ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID']?._value ??
        device['Device.WiFi.SSID.2.SSID']?._value ?? 'N/A',
      channel: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel']?._value ?? 0,
      clients: 0,
      enabled: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable']?._value ?? false,
    },
  };
}
