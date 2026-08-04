import express, { Request, Response } from 'express';
const app = express();

app.use(express.json());

const diagnosticState: Record<string, any> = {};

function generatePingResult(host: string) {
  const avg = Math.floor(Math.random() * 30) + 5;
  const min = Math.floor(avg * 0.7);
  const max = Math.floor(avg * 1.5);
  const failure = Math.random() > 0.9 ? Math.floor(Math.random() * 2) + 1 : 0;
  const success = 4 - failure;
  return {
    DiagnosticsState: 'Complete',
    Host: host,
    NumberOfRepetitions: 4,
    Timeout: 1000,
    DataBlockSize: 64,
    SuccessCount: success,
    FailureCount: failure,
    AverageResponseTime: avg,
    MinimumResponseTime: min,
    MaximumResponseTime: max,
  };
}

function generateTracerouteResult(host: string) {
  const hopCount = Math.floor(Math.random() * 10) + 5;
  const hops: Record<string, any> = {};
  for (let i = 1; i <= hopCount; i++) {
    hops[i.toString()] = {
      HopNumber: i,
      Host: i === hopCount ? host : `${10 + i}.0.0.${i}`,
      Rtt: Math.floor(Math.random() * 50) + 5,
    };
  }
  return {
    DiagnosticsState: 'Complete',
    Host: host,
    MaxHopCount: 30,
    Timeout: 5000,
    ResponseTime: Math.floor(Math.random() * 100) + 20,
    RouteHopsNumberOfEntries: hopCount,
    RouteHops: hops,
  };
}

const BASE_PORTS = {
  'InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig': {
    '1': {
      Status: { _value: 'Up' },
      MaxBitRate: { _value: '1000' },
      Duplex: { _value: 'Full' },
      MACAddress: { _value: 'AA:BB:CC:DD:EE:01' },
      Alias: { _value: 'LAN 1' },
      Stats: { BytesReceived: { _value: 1024000000 }, BytesSent: { _value: 512000000 }, ErrorsReceived: { _value: 0 }, ErrorsSent: { _value: 0 }, DiscardPacketsReceived: { _value: 2 }, DiscardPacketsSent: { _value: 0 } }
    },
    '2': {
      Status: { _value: 'Up' },
      MaxBitRate: { _value: '1000' },
      Duplex: { _value: 'Full' },
      MACAddress: { _value: 'AA:BB:CC:DD:EE:02' },
      Alias: { _value: 'LAN 2' },
      Stats: { BytesReceived: { _value: 512000000 }, BytesSent: { _value: 256000000 }, ErrorsReceived: { _value: 0 }, ErrorsSent: { _value: 0 }, DiscardPacketsReceived: { _value: 0 }, DiscardPacketsSent: { _value: 0 } }
    },
    '3': {
      Status: { _value: 'Up' },
      MaxBitRate: { _value: '1000' },
      Duplex: { _value: 'Full' },
      MACAddress: { _value: 'AA:BB:CC:DD:EE:03' },
      Alias: { _value: 'LAN 3' },
      Stats: { BytesReceived: { _value: 128000000 }, BytesSent: { _value: 64000000 }, ErrorsReceived: { _value: 0 }, ErrorsSent: { _value: 0 }, DiscardPacketsReceived: { _value: 0 }, DiscardPacketsSent: { _value: 0 } }
    },
    '4': {
      Status: { _value: 'Up' },
      MaxBitRate: { _value: '100' },
      Duplex: { _value: 'Half' },
      MACAddress: { _value: 'AA:BB:CC:DD:EE:04' },
      Alias: { _value: 'LAN 4' },
      Stats: { BytesReceived: { _value: 64000000 }, BytesSent: { _value: 32000000 }, ErrorsReceived: { _value: 5 }, ErrorsSent: { _value: 2 }, DiscardPacketsReceived: { _value: 10 }, DiscardPacketsSent: { _value: 1 } }
    }
  },
  'InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig': {
    '1': {
      Status: { _value: 'Up' },
      MaxBitRate: { _value: '1000' },
      Duplex: { _value: 'Full' },
      MACAddress: { _value: 'AA:BB:CC:DD:EE:00' },
      Alias: { _value: 'WAN' },
      Stats: { BytesReceived: { _value: 5000000000 }, BytesSent: { _value: 1000000000 }, ErrorsReceived: { _value: 0 }, ErrorsSent: { _value: 0 }, DiscardPacketsReceived: { _value: 0 }, DiscardPacketsSent: { _value: 0 } }
    }
  },
  'Device.IP.Diagnostics.IPPing': {
    DiagnosticsState: { _value: 'None' },
  },
  'Device.IP.Diagnostics.TraceRoute': {
    DiagnosticsState: { _value: 'None' },
  },
};

function mergeDiagnosticState(deviceId: string, deviceObj: any) {
  const state = diagnosticState[deviceId];
  if (!state) return deviceObj;
  const merged = { ...deviceObj };
  if (state.ping) {
    merged['Device.IP.Diagnostics.IPPing'] = {
      ...(merged['Device.IP.Diagnostics.IPPing'] || {}),
      DiagnosticsState: { _value: state.ping.DiagnosticsState },
      Host: { _value: state.ping.Host },
      NumberOfRepetitions: { _value: state.ping.NumberOfRepetitions },
      Timeout: { _value: state.ping.Timeout },
      DataBlockSize: { _value: state.ping.DataBlockSize },
      SuccessCount: { _value: state.ping.SuccessCount },
      FailureCount: { _value: state.ping.FailureCount },
      AverageResponseTime: { _value: state.ping.AverageResponseTime },
      MinimumResponseTime: { _value: state.ping.MinimumResponseTime },
      MaximumResponseTime: { _value: state.ping.MaximumResponseTime },
    };
  }
  if (state.traceroute) {
    const routeHops: Record<string, any> = {};
    if (state.traceroute.RouteHops) {
      Object.keys(state.traceroute.RouteHops).forEach(k => {
        routeHops[k] = {
          HopNumber: { _value: state.traceroute.RouteHops[k].HopNumber },
          Host: { _value: state.traceroute.RouteHops[k].Host },
          Rtt: { _value: state.traceroute.RouteHops[k].Rtt },
        };
      });
    }
    merged['Device.IP.Diagnostics.TraceRoute'] = {
      ...(merged['Device.IP.Diagnostics.TraceRoute'] || {}),
      DiagnosticsState: { _value: state.traceroute.DiagnosticsState },
      Host: { _value: state.traceroute.Host },
      MaxHopCount: { _value: state.traceroute.MaxHopCount },
      Timeout: { _value: state.traceroute.Timeout },
      ResponseTime: { _value: state.traceroute.ResponseTime },
      RouteHopsNumberOfEntries: { _value: state.traceroute.RouteHopsNumberOfEntries },
      RouteHops: routeHops,
    };
  }
  return merged;
}

function createBaseDevice(overrides: Record<string, any>) {
  return { ...BASE_PORTS, ...overrides };
}

const applyProjection = (device: any, projection: string): any => {
  if (!projection) return device;
  const prefixes = projection.split(',').map(p => p.trim().replace(/\.\*$/, ''));
  const result: any = {};
  for (const key of Object.keys(device)) {
    if (prefixes.some(p => key.startsWith(p))) {
      result[key] = device[key];
    }
  }
  return Object.keys(result).length > 0 ? result : device;
};

app.get('/devices', (req: Request, res: Response) => {
  const projection = req.query.projection as string;
  let devices = [
    createBaseDevice({
      _id: 'device-001',
      DeviceID: { SerialNumber: 'ZTEGC1234567', ProductClass: 'F670L', Manufacturer: 'ZTE' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.100' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'joao.silva@provedor' },
      'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: 'V2.0.10' },
      'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 86400 },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'CASA_100_2G' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable': { _value: true },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'CASA_100_5G' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable': { _value: true },
      'Device.WiFi.Radio.1.Enable': { _value: true },
      'Device.WiFi.Radio.1.Status': { _value: 'Up' },
      'Device.WiFi.Radio.1.AutoChannelEnable': { _value: false },
      'Device.WiFi.Radio.1.Channel': { _value: 6 },
      'Device.WiFi.Radio.1.OperatingChannelBandwidth': { _value: '20MHz' },
      'Device.WiFi.Radio.1.TransmitPower': { _value: 100 },
      'Device.WiFi.Radio.1.SupportedStandards': { _value: 'b,g,n' },
      'Device.WiFi.SSID.1.SSID': { _value: 'CASA_100_2G' },
      'Device.WiFi.AccessPoint.1.SSIDAdvertisementEnabled': { _value: true },
      'Device.WiFi.AccessPoint.1.Security.ModeEnabled': { _value: 'WPA2-Personal' },
      'Device.WiFi.AccessPoint.1.Security.KeyPassphrase': { _value: 'Senha123456' },
      'Device.WiFi.AccessPoint.1.MUMIMOEnabled': { _value: false },
      'Device.WiFi.AccessPoint.1.IsolationEnable': { _value: false },
      'Device.WiFi.Radio.2.Enable': { _value: true },
      'Device.WiFi.Radio.2.Status': { _value: 'Up' },
      'Device.WiFi.Radio.2.AutoChannelEnable': { _value: false },
      'Device.WiFi.Radio.2.Channel': { _value: 36 },
      'Device.WiFi.Radio.2.OperatingChannelBandwidth': { _value: '80MHz' },
      'Device.WiFi.Radio.2.TransmitPower': { _value: 100 },
      'Device.WiFi.Radio.2.SupportedStandards': { _value: 'a,n,ac' },
      'Device.WiFi.SSID.2.SSID': { _value: 'CASA_100_5G' },
      'Device.WiFi.AccessPoint.2.SSIDAdvertisementEnabled': { _value: true },
      'Device.WiFi.AccessPoint.2.Security.ModeEnabled': { _value: 'WPA2/WPA3-Personal' },
      'Device.WiFi.AccessPoint.2.Security.KeyPassphrase': { _value: 'Senha123456' },
      'Device.WiFi.AccessPoint.2.MUMIMOEnabled': { _value: true },
      'Device.WiFi.AccessPoint.2.IsolationEnable': { _value: false },
      lastInform: new Date().toISOString()
    }),
    createBaseDevice({
      _id: 'device-002',
      DeviceID: { SerialNumber: 'HWTC98765432', ProductClass: 'HG8245H', Manufacturer: 'Huawei' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.101' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'maria.oliveira@provedor' },
      'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: 'V5.R019C10' },
      'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 1555200 },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'WIFI_MARIA' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable': { _value: true },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'WIFI_MARIA_5G' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable': { _value: true },
      'Device.WiFi.Radio.1.Enable': { _value: true },
      'Device.WiFi.Radio.1.Status': { _value: 'Up' },
      'Device.WiFi.Radio.1.AutoChannelEnable': { _value: true },
      'Device.WiFi.Radio.1.Channel': { _value: 11 },
      'Device.WiFi.Radio.1.OperatingChannelBandwidth': { _value: '20MHz' },
      'Device.WiFi.Radio.1.TransmitPower': { _value: 100 },
      'Device.WiFi.Radio.1.SupportedStandards': { _value: 'b,g,n' },
      'Device.WiFi.SSID.1.SSID': { _value: 'WIFI_MARIA' },
      'Device.WiFi.AccessPoint.1.SSIDAdvertisementEnabled': { _value: true },
      'Device.WiFi.AccessPoint.1.Security.ModeEnabled': { _value: 'WPA2-Personal' },
      'Device.WiFi.AccessPoint.1.Security.KeyPassphrase': { _value: 'MariaWifi123' },
      'Device.WiFi.AccessPoint.1.MUMIMOEnabled': { _value: false },
      'Device.WiFi.AccessPoint.1.IsolationEnable': { _value: false },
      'Device.WiFi.Radio.2.Enable': { _value: true },
      'Device.WiFi.Radio.2.Status': { _value: 'Up' },
      'Device.WiFi.Radio.2.AutoChannelEnable': { _value: true },
      'Device.WiFi.Radio.2.Channel': { _value: 44 },
      'Device.WiFi.Radio.2.OperatingChannelBandwidth': { _value: '80MHz' },
      'Device.WiFi.Radio.2.TransmitPower': { _value: 100 },
      'Device.WiFi.Radio.2.SupportedStandards': { _value: 'a,n,ac,ax' },
      'Device.WiFi.SSID.2.SSID': { _value: 'WIFI_MARIA_5G' },
      'Device.WiFi.AccessPoint.2.SSIDAdvertisementEnabled': { _value: true },
      'Device.WiFi.AccessPoint.2.Security.ModeEnabled': { _value: 'WPA2/WPA3-Personal' },
      'Device.WiFi.AccessPoint.2.Security.KeyPassphrase': { _value: 'MariaWifi123' },
      'Device.WiFi.AccessPoint.2.MUMIMOEnabled': { _value: true },
      'Device.WiFi.AccessPoint.2.IsolationEnable': { _value: false },
      lastInform: new Date().toISOString()
    }),
    createBaseDevice({
      _id: 'device-003',
      DeviceID: { SerialNumber: 'TPLK44556677', ProductClass: 'XC220-G3', Manufacturer: 'TP-Link' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.102' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'carlos.tech@provedor' },
      'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: '1.2.0' },
      'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 3600 },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'TPLINK_TESTE' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable': { _value: true },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'TPLINK_TESTE_5G' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable': { _value: true },
      'Device.WiFi.Radio.1.Enable': { _value: true },
      'Device.WiFi.Radio.1.Status': { _value: 'Up' },
      'Device.WiFi.Radio.1.AutoChannelEnable': { _value: false },
      'Device.WiFi.Radio.1.Channel': { _value: 1 },
      'Device.WiFi.Radio.1.OperatingChannelBandwidth': { _value: '20MHz' },
      'Device.WiFi.Radio.1.TransmitPower': { _value: 100 },
      'Device.WiFi.Radio.1.SupportedStandards': { _value: 'b,g,n' },
      'Device.WiFi.SSID.1.SSID': { _value: 'TPLINK_TESTE' },
      'Device.WiFi.AccessPoint.1.SSIDAdvertisementEnabled': { _value: true },
      'Device.WiFi.AccessPoint.1.Security.ModeEnabled': { _value: 'WPA2-Personal' },
      'Device.WiFi.AccessPoint.1.Security.KeyPassphrase': { _value: 'TpLinkPass123' },
      'Device.WiFi.AccessPoint.1.MUMIMOEnabled': { _value: false },
      'Device.WiFi.AccessPoint.1.IsolationEnable': { _value: false },
      'Device.WiFi.Radio.2.Enable': { _value: true },
      'Device.WiFi.Radio.2.Status': { _value: 'Up' },
      'Device.WiFi.Radio.2.AutoChannelEnable': { _value: false },
      'Device.WiFi.Radio.2.Channel': { _value: 149 },
      'Device.WiFi.Radio.2.OperatingChannelBandwidth': { _value: '80MHz' },
      'Device.WiFi.Radio.2.TransmitPower': { _value: 100 },
      'Device.WiFi.Radio.2.SupportedStandards': { _value: 'a,n,ac,ax' },
      'Device.WiFi.SSID.2.SSID': { _value: 'TPLINK_TESTE_5G' },
      'Device.WiFi.AccessPoint.2.SSIDAdvertisementEnabled': { _value: true },
      'Device.WiFi.AccessPoint.2.Security.ModeEnabled': { _value: 'WPA2/WPA3-Personal' },
      'Device.WiFi.AccessPoint.2.Security.KeyPassphrase': { _value: 'TpLinkPass123' },
      'Device.WiFi.AccessPoint.2.MUMIMOEnabled': { _value: true },
      'Device.WiFi.AccessPoint.2.IsolationEnable': { _value: false },
      lastInform: new Date().toISOString()
    }),
    createBaseDevice({
      _id: 'device-004',
      DeviceID: { SerialNumber: 'ZTEGC99887766', ProductClass: 'F680', Manufacturer: 'ZTE' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.30.50' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'empresa.contoso@provedor' },
      'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: 'V3.1.5' },
      'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 2592000 },
      lastInform: new Date().toISOString()
    }),
    createBaseDevice({
      _id: 'device-005',
      DeviceID: { SerialNumber: 'INTL55667788', ProductClass: '1210-AC', Manufacturer: 'Intelbras' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '189.50.60.11' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'residencial.teste@provedor' },
      'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: '1.0.8' },
      'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 43200 },
      lastInform: new Date().toISOString()
    })
  ].map(d => mergeDiagnosticState(d._id, d));

  const queryParam = req.query.query as string;
  if (queryParam) {
    try {
      const query = JSON.parse(queryParam);
      if (query._id) {
        const device = devices.find(d => d._id === query._id);
        return res.json(device ? [applyProjection(device, projection)] : []);
      }
    } catch (e) {
      console.error('Error parsing query param', e);
    }
  }
  
  res.json(devices.map(d => applyProjection(d, projection)));
});


app.post('/devices/:id/tasks', (req: Request, res: Response) => {
  console.log(`POST /devices/${req.params.id}/tasks - Body:`, JSON.stringify(req.body));
  const { name, parameterValues, objectName, url, fileType, file } = req.body;

  const validNames = [
    'reboot', 'setParameterValues', 'refreshObject',
    'addObject', 'deleteObject', 'factoryReset',
    'download', 'upload'
  ];

  if (validNames.includes(name)) {
    const response: any = {
      _id: `task-${Date.now()}`,
      device: req.params.id,
      name: name,
      status: 'pending',
      timestamp: new Date().toISOString()
    };
    if (objectName) response.objectName = objectName;
    if (url) response.url = url;
    if (fileType) response.fileType = fileType;
    if (file) response.file = file;

    if (name === 'setParameterValues' && parameterValues) {
      const deviceId = req.params.id;
      let isPing = false, isTraceroute = false;
      let pingParams: Record<string, string> = {};
      let traceParams: Record<string, string> = {};

      for (const pv of parameterValues) {
        const path = pv[0];
        const val = pv[1];
        if (path.includes('IPPing.')) {
          isPing = true;
          pingParams[path.split('.').pop()] = val;
        } else if (path.includes('TraceRoute.')) {
          isTraceroute = true;
          traceParams[path.split('.').pop()] = val;
        }
      }

      if (isPing && pingParams.DiagnosticsState === 'Requested') {
        if (!diagnosticState[deviceId]) diagnosticState[deviceId] = {};
        diagnosticState[deviceId].ping = { DiagnosticsState: 'Running', Host: pingParams.Host || '8.8.8.8', NumberOfRepetitions: parseInt(pingParams.NumberOfRepetitions || '4'), Timeout: parseInt(pingParams.Timeout || '1000'), DataBlockSize: parseInt(pingParams.DataBlockSize || '64') };
        setTimeout(() => {
          if (diagnosticState[deviceId]) {
            diagnosticState[deviceId].ping = generatePingResult(diagnosticState[deviceId].ping?.Host || '8.8.8.8');
          }
        }, 2000);
      }

      if (isTraceroute && traceParams.DiagnosticsState === 'Requested') {
        if (!diagnosticState[deviceId]) diagnosticState[deviceId] = {};
        diagnosticState[deviceId].traceroute = { DiagnosticsState: 'Running', Host: traceParams.Host || '8.8.8.8', MaxHopCount: parseInt(traceParams.MaxHopCount || '30'), Timeout: parseInt(traceParams.Timeout || '5000') };
        setTimeout(() => {
          if (diagnosticState[deviceId]) {
            diagnosticState[deviceId].traceroute = generateTracerouteResult(diagnosticState[deviceId].traceroute?.Host || '8.8.8.8');
          }
        }, 2500);
      }
    }

    return res.json(response);
  }

  res.status(400).json({ error: 'Invalid task name' });
});

app.delete('/devices/:id', (req: Request, res: Response) => {
  const deviceId = decodeURIComponent(req.params.id);
  console.log(`[GenieACS Mock] DELETE /devices/${deviceId}`);
  return res.status(200).json({ status: 'deleted', deviceId });
});

app.get('/faults', (req: Request, res: Response) => {
  const queryParam = req.query.query as string;
  let deviceId: string | null = null;
  if (queryParam) {
    try {
      const query = JSON.parse(queryParam);
      deviceId = query.device || null;
    } catch (e) {}
  }

  const faults = [
    {
      _id: 'fault-001',
      device: 'device-001',
      code: '8900',
      message: 'WAN connection lost - PPP LCP echo timeout',
      event: '8 DIAGNOSTICS COMPLETE',
      timestamp: new Date(Date.now() - 60000).toISOString()
    },
    {
      _id: 'fault-002',
      device: 'device-001',
      code: '',
      message: 'ONU registration successful',
      event: '1 BOOTSTRAP',
      timestamp: new Date(Date.now() - 300000).toISOString()
    },
    {
      _id: 'fault-003',
      device: 'device-002',
      code: '9001',
      message: 'WiFi channel change due to radar detection (DFS)',
      event: '4 PERIODIC',
      timestamp: new Date(Date.now() - 120000).toISOString()
    },
    {
      _id: 'fault-004',
      device: 'device-003',
      code: '',
      message: 'Firmware upgrade completed to version 1.2.1',
      event: '6 TRANSFER COMPLETE',
      timestamp: new Date(Date.now() - 3600000).toISOString()
    },
    {
      _id: 'fault-005',
      device: 'device-005',
      code: '',
      message: 'Device rebooted - scheduled maintenance',
      event: '1 BOOTSTRAP',
      timestamp: new Date(Date.now() - 1800000).toISOString()
    }
  ];

  if (deviceId) {
    return res.json(faults.filter(f => f.device === deviceId));
  }
  res.json(faults);
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'genieacs-mock' });
});

app.listen(7557, () => {
  console.log(' GenieACS Mock rodando em http://localhost:7557');
});
