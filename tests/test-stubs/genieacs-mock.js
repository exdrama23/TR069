const express = require('express');
const app = express();

app.use(express.json());

// Simula listagem de devices
app.get('/devices', (req, res) => {
  const devices = [
    {
      _id: 'device-001',
      DeviceID: {
        Manufacturer: 'ZTEGC123456',
        SerialNumber: 'SN-001-TEST'
      },
      connected: true,
      lastInform: new Date().toISOString()
    },
    {
      _id: 'device-002',
      DeviceID: {
        Manufacturer: 'HWTC9876543',
        SerialNumber: 'SN-002-TEST'
      },
      connected: true,
      lastInform: new Date().toISOString()
    }
  ];
  
  res.json(devices);
});

// Simula tarefas de device
app.post('/devices/:id/tasks', (req, res) => {
  const { name } = req.body;
  
  if (name === 'reboot' || name === 'setParameterValues') {
    return res.json({
      _id: `task-${Date.now()}`,
      device: req.params.id,
      name: name,
      status: 'pending',
      timestamp: new Date().toISOString()
    });
  }
  
  res.status(400).json({ error: 'Invalid task name' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'genieacs-mock' });
});

app.listen(7557, () => {
  console.log('🔌 GenieACS Mock rodando em http://localhost:7557');
});
