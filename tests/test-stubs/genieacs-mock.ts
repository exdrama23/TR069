import express, { Request, Response } from 'express';
const app = express();

app.use(express.json());


app.get('/devices', (req: Request, res: Response) => {
  const devices = [
    {
      _id: 'device-001',
      DeviceID: {
        Manufacturer: 'ZTEGC123456',
        SerialNumber: 'SN-001-TEST',
        ProductClass: 'F670L'
      },
      connected: true,
      lastInform: new Date().toISOString(),
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'cliente_teste_001' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.30' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'CASA_001_2G' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'CASA_001_5G' }
    },
    {
      _id: 'device-002',
      DeviceID: {
        Manufacturer: 'HWTC9876543',
        SerialNumber: 'SN-002-TEST',
        ProductClass: 'HG8245H'
      },
      connected: true,
      lastInform: new Date().toISOString(),
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'cliente_teste_002' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.31' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'CASA_002_2G' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'CASA_002_5G' }
    },
    {
      _id: 'device-003',
      DeviceID: {
        Manufacturer: 'ZTEGC999999',
        SerialNumber: 'SN-003-ONLINE',
        ProductClass: 'F670L'
      },
      connected: true,
      lastInform: new Date().toISOString(),
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'cliente_fibra_1000' },
      'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '189.100.200.50' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'FIBRA_ALTA_PERFORMANCE' },
      'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'FIBRA_ALTA_PERFORMANCE_5G' }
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
