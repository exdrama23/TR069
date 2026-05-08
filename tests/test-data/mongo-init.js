// Dados anonimizados de teste (sem dados reais)
db = db.getSiblingDB('tr069_acs_test');

db.createCollection('auditlogs');

db.auditlogs.insertMany([
  {
    action: 'device_reboot',
    deviceId: 'device-001',
    deviceName: 'CPE-ANONIMIZADO-001',
    user: 'admin@test.local',
    timestamp: new Date(),
    status: 'success',
    details: {
      command: 'reboot',
      result: 'Device rebooted successfully'
    }
  },
  {
    action: 'device_sync',
    deviceId: 'device-002',
    deviceName: 'CPE-ANONIMIZADO-002',
    user: 'admin@test.local',
    timestamp: new Date(),
    status: 'success',
    details: {
      command: 'sync',
      result: 'Parameters synchronized'
    }
  }
]);

db.auditlogs.createIndex({ timestamp: -1 });
db.auditlogs.createIndex({ deviceId: 1 });

console.log('✅ Dados de teste carregados');
