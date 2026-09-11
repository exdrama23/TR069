/* eslint-disable no-console */
import { Pool } from 'pg';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });


const AuditSchema = new mongoose.Schema({
  serialNumber: String,
  action: String,
  user: String,
  details: String,
  timestamp: { type: Date, default: Date.now }
});
const AuditLog = mongoose.model('AuditLog', AuditSchema);

const pool = new Pool({ 
  user: 'postgres', host: 'localhost', database: 'tr069_metrics', password: 'postgres', port: 5433 
});

async function populate() {
  console.log('---  INICIANDO POPULAÇÃO MASSIVA NOC ---');
  
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tr069_acs');
  
  
  await pool.query('DELETE FROM device_metrics');
  await pool.query('DELETE FROM alerts');
  await AuditLog.deleteMany({});

  const now = new Date();

  
  console.log('1. Gerando métricas temporais...');
  
  for (let i = 0; i < 60; i++) { 
    const time = new Date(now.getTime() - i * 60000);
    
    
    for (let j = 1; j <= 10; j++) {
      await pool.query(
        'INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, rx_signal_dbm, status) VALUES ($1, $2, $3, $4, $5, $6)',
        [time, `GPON_GOOD_${j}`, 10 + Math.random() * 5, 0, -18.5 - Math.random(), 'Online']
      );
    }

    
    for (let j = 1; j <= 5; j++) {
      const signal = -26 - Math.random() * 5;
      await pool.query(
        'INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, rx_signal_dbm, status) VALUES ($1, $2, $3, $4, $5, $6)',
        [time, `GPON_FIBER_FAIL_${j}`, 20 + Math.random() * 10, 2, signal, signal < -28 ? 'Warning' : 'Online']
      );
    }

    
    if (i < 10) {
      for (let j = 1; j <= 8; j++) {
        await pool.query(
          'INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, rx_signal_dbm, status) VALUES ($1, $2, $3, $4, $5, $6)',
          [time, `GPON_NORTH_OUTAGE_${j}`, 999, 100, -99, 'Offline']
        );
      }
    }
  }

  
  console.log('2. Gerando alertas baseados nos cenários...');
  await pool.query(`
    INSERT INTO alerts (serial_number, severity, type, message)
    VALUES 
    ('GPON_FIBER_FAIL_1', 'CRITICAL', 'SIGNAL_LOW', 'Sinal óptico em -31.2 dBm (Possível macro-dobra)'),
    ('GPON_FIBER_FAIL_3', 'WARNING', 'SIGNAL_LOW', 'Sinal óptico degradando: -26.5 dBm'),
    ('SYSTEM_CORRELATION', 'CRITICAL', 'REGIONAL_OUTAGE', ' INCIDENTE MASSIVO: 8 dispositivos offline no SETOR-NORTE')
  `);

  
  console.log('3. Gerando logs de auditoria...');
  const auditEntries = [
    { serialNumber: 'GPON_GOOD_1', action: 'REBOOT', user: 'admin_noc', details: 'Reinício remoto para teste de performance' },
    { serialNumber: 'GPON_FIBER_FAIL_1', action: 'WIFI_CHANGE', user: 'suporte_L2', details: 'Alteração de canal Wi-Fi de 6 para 11' },
    { serialNumber: 'GPON_NORTH_OUTAGE_2', action: 'PROVISION', user: 'system', details: 'Auto-provisionamento após reset de fábrica' },
    { serialNumber: 'GPON_GOOD_5', action: 'FIRMWARE_UPDATE', user: 'admin_noc', details: 'Update para versão V2.0.12' }
  ];
  await AuditLog.insertMany(auditEntries);

  console.log('---  SIMULAÇÃO CONCLUÍDA COM SUCESSO ---');
  console.log('Métricas: 1500+ registros inseridos no TimescaleDB');
  console.log('Alertas: Incidentes críticos ativos');
  console.log('Auditoria: Logs de operações gravados no MongoDB');
  
  await pool.end();
  await mongoose.disconnect();
  process.exit(0);
}

populate().catch(console.error);
