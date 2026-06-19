export function buildCpeModel(overrides?: Record<string, unknown>) {
  return {
    _id: '507f191e810c19729de860ea',
    serialNumber: 'GPON12345678',
    modelName: 'F670L',
    manufacturer: 'FiberHome',
    productClass: 'F670L',
    hardwareVersion: 'V1.0',
    softwareVersion: 'V3.2.1',
    ipAddress: '192.168.1.100',
    status: 'Online' as const,
    lastInform: '2026-06-17T10:00:00.000Z',
    uptime: 86400,
    ...overrides,
  };
}

export function buildGenieacsDevice(overrides?: Record<string, unknown>) {
  return {
    _id: '507f191e810c19729de860ea',
    'DeviceID.SerialNumber': { _value: 'GPON12345678' },
    'DeviceID.ProductClass': { _value: 'F670L' },
    'InternetGatewayDevice.DeviceInfo.HardwareVersion': { _value: 'V1.0' },
    'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: 'V3.2.1' },
    'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 86400 },
    'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.30' },
    'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'pppoe@user' },
    'InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress': { _value: 'AA:BB:CC:DD:EE:FF' },
    'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'WiFi-2G' },
    'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel': { _value: 6 },
    'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable': { _value: true },
    'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'WiFi-5G' },
    'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel': { _value: 36 },
    'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable': { _value: true },
    lastInform: '2026-06-17T10:00:00.000Z',
    ...overrides,
  };
}

export function buildGenieacsTr181Device(overrides?: Record<string, unknown>) {
  return {
    _id: '507f191e810c19729de860eb',
    'DeviceID.SerialNumber': { _value: 'TR181SN001' },
    'DeviceID.ProductClass': { _value: 'HG8245' },
    'Device.DeviceInfo.HardwareVersion': { _value: 'V2.0' },
    'Device.DeviceInfo.SoftwareVersion': { _value: 'V5.1.0' },
    'Device.DeviceInfo.UpTime': { _value: 172800 },
    'Device.WiFi.SSID.1.SSID': { _value: 'TR181-2G' },
    'Device.WiFi.SSID.2.SSID': { _value: 'TR181-5G' },
    'Device.WiFi.Radio.1.Channel': { _value: 11 },
    'Device.WiFi.Radio.2.Channel': { _value: 149 },
    'Device.IP.Diagnostics.IPPing.DiagnosticsState': { _value: 'None' },
    lastInform: '2026-06-17T10:00:00.000Z',
    ...overrides,
  };
}

export function buildConnectedDevices() {
  return {
    'Device.Hosts.Host': {
      '1': {
        HostName: { _value: 'PC-Joao' },
        IPAddress: { _value: '192.168.1.10' },
        MACAddress: { _value: '11:22:33:44:55:66' },
        InterfaceType: { _value: 'WiFi' },
        Active: { _value: true },
        LastLeaseTime: { _value: '2026-06-17T09:00:00.000Z' },
      },
      '2': {
        HostName: { _value: 'TV-Sala' },
        IPAddress: { _value: '192.168.1.20' },
        MACAddress: { _value: 'AA:BB:CC:11:22:33' },
        InterfaceType: { _value: 'Ethernet' },
        Active: { _value: false },
        LastLeaseTime: { _value: '2026-06-16T20:00:00.000Z' },
      },
    },
  };
}

export function buildPingDiagnosticResult() {
  return {
    DiagnosticsState: { _value: 'Complete' },
    SuccessCount: { _value: 4 },
    FailureCount: { _value: 0 },
    AverageResponseTime: { _value: 15 },
    MinimumResponseTime: { _value: 12 },
    MaximumResponseTime: { _value: 18 },
  };
}
