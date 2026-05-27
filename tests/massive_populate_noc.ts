import mongoose from 'mongoose';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Configuração MongoDB (CPEs e Auditoria)
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tr069_acs';

// Configuração Postgres (Métricas)
const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:5433/tr069_metrics'
});

const devices = [
  { serialNumber: 'ZTEGC1234567', model: 'F670L', vendor: 'ZTE', ip: '177.10.20.100', pppoe: 'joao.silva@provedor' },
  { serialNumber: 'HWTC98765432', model: 'HG8245H', vendor: 'Huawei', ip: '177.10.20.101', pppoe: 'maria.oliveira@provedor' },
  { serialNumber: 'TPLK44556677', model: 'XC220-G3', vendor: 'TP-Link', ip: '177.10.20.102', pppoe: 'carlos.tech@provedor' },
  { serialNumber: 'ZTEGC99887766', model: 'F680', vendor: 'ZTE', ip: '177.10.30.50', pppoe: 'empresa.contoso@provedor' },
  { serialNumber: 'HWTC11223344', model: 'EG8145V5', vendor: 'Huawei', ip: '189.50.60.10', pppoe: 'suporte.ti@provedor' },
  { serialNumber: 'INTL55667788', model: '1210-AC', vendor: 'Intelbras', ip: '189.50.60.11', pppoe: 'residencial.teste@provedor' },
];

async function populate() {
  console.log('🚀 Iniciando população de dados de teste...');

  try {
    // 1. Conectar MongoDB
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Conectado');

    // 2. Limpar e Inserir no Postgres (Device Metrics)
    // Criamos uma tabela mock se não existir para o teste
    await pool.query(`
      CREATE TABLE IF NOT EXISTS device_metrics (
        time TIMESTAMPTZ NOT NULL,
        serial_number TEXT NOT NULL,
        latency_ms INTEGER,
        packet_loss_pct INTEGER,
        rx_signal_dbm NUMERIC,
        status TEXT
      );
    `);

    for (const dev of devices) {
      const status = Math.random() > 0.8 ? 'Offline' : (Math.random() > 0.7 ? 'Warning' : 'Online');
      const signal = status === 'Offline' ? 0 : (-19.0 - Math.random() * 5).toFixed(2);
      const latency = status === 'Online' ? Math.floor(Math.random() * 20) + 5 : 999;
      
      await pool.query(
        'INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, rx_signal_dbm, status) VALUES (NOW(), $1, $2, $3, $4, $5)',
        [dev.serialNumber, latency, status === 'Online' ? 0 : 100, signal, status]
      );
      
      console.log(`📡 Métrica inserida para ${dev.serialNumber} [${status}]`);
    }

    console.log('✅ Dados inseridos com sucesso!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erro ao popular dados:', err);
    process.exit(1);
  }
}

populate();
