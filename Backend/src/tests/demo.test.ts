/* eslint-disable no-console */
import { Queue } from 'bullmq';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

describe('NOC Proactive Demo', () => {
  const redisConfig = { host: 'localhost', port: 6379 };
  const pool = new Pool({ 
    user: 'postgres',
    host: 'localhost',
    database: 'tr069_metrics',
    password: 'postgres',
    port: 5432,
  });
  const queue = new Queue('monitoring-tasks', { connection: redisConfig });

  afterAll(async () => {
    await pool.end();
    await queue.close();
  });

  it.skip('deve processar pings, salvar no TimescaleDB e gerar alertas proativos', async () => {
    console.log('--- ️ EXECUTANDO TESTE NOC PROATIVO ---');

    const devices = [
      { serial: 'GPON_DEMO_01', ip: '127.0.0.1' },
      { serial: 'GPON_DEMO_02', ip: '1.1.1.1' }
    ];

    for (const dev of devices) {
      await queue.add('check-device', { 
        serialNumber: dev.serial, 
        ipAddress: dev.ip 
      });
    }

    console.log('Aguardando processamento...');
    await new Promise(r => setTimeout(r, 5000));

    const summary = await pool.query(`
      SELECT status, COUNT(*) FROM (
        SELECT DISTINCT ON (serial_number) status 
        FROM device_metrics 
        ORDER BY serial_number, time DESC
      ) s GROUP BY status
    `);
    console.log(' Sumário de Status:');
    console.table(summary.rows);

    const alerts = await pool.query('SELECT severity, type, message FROM alerts WHERE resolved = FALSE');
    console.log(' Alertas Detectados:');
    console.table(alerts.rows);

    expect(summary.rows.length).toBeGreaterThan(0);
  }, 15000);
});
