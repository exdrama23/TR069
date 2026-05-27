import express, { Request, Response } from 'express';
const app = express();

app.use(express.json());


app.get('/devices', (req: Request, res: Response) => {
  const devices = [
    {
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
      // TR-181 Wi-Fi Data Model (2.4GHz - Radio.1)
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
      // TR-181 Wi-Fi Data Model (5GHz - Radio.2)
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
    },
    {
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
      // TR-181 Wi-Fi Data Model (2.4GHz)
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
      // TR-181 Wi-Fi Data Model (5GHz)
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
    },
    {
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
      // TR-181 Wi-Fi Data Model (2.4GHz)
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
      // TR-181 Wi-Fi Data Model (5GHz)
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
    },
    {
      _id: 'device-004',
      DeviceID: { SerialNumber: 'ZTEGC99887766', ProductClass: 'F680', Manufacturer: 'ZTE' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.30.50' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'empresa.contoso@provedor' },
      'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: 'V3.1.5' },
      'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 2592000 },
      lastInform: new Date().toISOString()
    },
    {
      _id: 'device-005',
      DeviceID: { SerialNumber: 'INTL55667788', ProductClass: '1210-AC', Manufacturer: 'Intelbras' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '189.50.60.11' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'residencial.teste@provedor' },
      'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: '1.0.8' },
      'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 43200 },
      lastInform: new Date().toISOString()
    }
  ];

  const queryParam = req.query.query as string;
  if (queryParam) {
    try {
      const query = JSON.parse(queryParam);
      if (query._id) {
        const device = devices.find(d => d._id === query._id);
        return res.json(device ? [device] : []);
      }
    } catch (e) {
      console.error('Error parsing query param', e);
    }
  }
  
  res.json(devices);
});


app.post('/devices/:id/tasks', (req: Request, res: Response) => {
  const { name } = req.body;
  
  if (name === 'reboot') {
    return res.json({
      _id: `task-${Date.now()}`,
      device: req.params.id,
      name: 'reboot',
      status: 'pending',
      timestamp: new Date().toISOString()
    });
  }
  
  res.status(400).json({ error: 'Invalid task name' });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'genieacs-mock' });
});

app.listen(7557, () => {
  console.log(' GenieACS Mock rodando em http://localhost:7557');
});
