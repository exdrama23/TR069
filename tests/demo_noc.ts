import { Queue } from 'bullmq';
import { Pool } from 'pg';
import axios from 'axios';

const redisConfig = { host: 'localhost', port: 6379 };
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/tr069_metrics' });
const queue = new Queue('monitoring-tasks', { connection: redisConfig });

async function runDemo() {
  console.log('--- ️ INICIANDO DEMONSTRAÇÃO NOC PROATIVO ---');

  
  const devices = [
    { serial: 'GPON000001', ip: '127.0.0.1' },
    { serial: 'GPON000002', ip: '127.0.0.1' }, 
    { serial: 'GPON000003', ip: '127.0.0.1' }
  ];

  console.log('2. Agendando tarefas de monitoramento na fila BullMQ...');
  for (const dev of devices) {
    await queue.add('check-device', { 
      serialNumber: dev.serial, 
      ipAddress: dev.ip 
    });
  }

  console.log('3. Aguardando processamento do Worker (3s)...');
  await new Promise(r => setTimeout(r, 3000));

  console.log('4.  CONSULTANDO DASHBOARD DE SUMÁRIO:');
  const summary = await pool.query(`
    SELECT status, COUNT(*) FROM (
      SELECT DISTINCT ON (serial_number) status 
      FROM device_metrics 
      ORDER BY serial_number, time DESC
    ) s GROUP BY status
  `);
  console.table(summary.rows);

  console.log('5.  CONSULTANDO ALERTAS CRÍTICOS GERADOS:');
  const alerts = await pool.query('SELECT severity, type, message FROM alerts WHERE resolved = FALSE');
  console.table(alerts.rows);

  console.log('6.  EXEMPLO DE HISTÓRICO DE SÉRIE TEMPORAL (TimescaleDB):');
  const history = await pool.query('SELECT time, serial_number, rx_signal_dbm FROM device_metrics LIMIT 5');
  console.table(history.rows);

  console.log('---  DEMONSTRAÇÃO CONCLUÍDA ---');
  process.exit(0);
}

runDemo().catch(console.error);
