import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.TIMESCALE_URL || 'postgresql://postgres:postgres@localhost:5432/tr069_metrics'
});

async function populateMetrics() {
  try {
    console.log('📊 Iniciando população de dados de teste...');
    
    // Usar um CPE de teste que existe no MongoDB
    const serialNumbers = ['SN-001-TEST', 'SN-002-TEST', 'SN-003-TEST'];
    const now = new Date();
    
    // Gerar dados para as últimas 24 horas
    for (const serialNumber of serialNumbers) {
      console.log(`\n📱 Gerando dados para: ${serialNumber}`);
      
      for (let hoursAgo = 24; hoursAgo >= 0; hoursAgo--) {
        const time = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
        
        // Simular valores realistas com variação
        const latency = 20 + Math.random() * 30 + (hoursAgo % 12) * 2; // 20-50ms
        const packetLoss = Math.random() * 5; // 0-5%
        const jitter = 2 + Math.random() * 8; // 2-10ms
        const rxSignal = -50 - Math.random() * 30; // -50 a -80 dBm
        const cpuUsage = Math.floor(30 + Math.random() * 40); // 30-70%
        const memUsage = Math.floor(40 + Math.random() * 40); // 40-80%
        const status = Math.random() > 0.1 ? 'Online' : 'Warning'; // 90% Online
        
        await pool.query(
          `INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, jitter_ms, rx_signal_dbm, cpu_usage_pct, mem_usage_pct, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [time, serialNumber, latency, packetLoss, jitter, rxSignal, cpuUsage, memUsage, status]
        );
      }
      console.log(`   ✅ 25 registros inseridos`);
    }
    
    // Verificar quantos registros foram inseridos
    const result = await pool.query('SELECT COUNT(*) as count FROM device_metrics');
    console.log(`\n✨ Total de registros na tabela: ${result.rows[0].count}`);
    console.log('🎉 Dados de teste populados com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro ao popular dados:', error);
  } finally {
    await pool.end();
  }
}

populateMetrics();
