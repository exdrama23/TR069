-- Ativar extensão TimescaleDB
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- Tabela de métricas (Hypertable)
CREATE TABLE IF NOT EXISTS device_metrics (
    time TIMESTAMPTZ NOT NULL,
    serial_number VARCHAR(100) NOT NULL,
    latency_ms FLOAT,
    packet_loss_pct FLOAT,
    jitter_ms FLOAT,
    rx_signal_dbm FLOAT,
    cpu_usage_pct SMALLINT,
    mem_usage_pct SMALLINT,
    status VARCHAR(30),
    simulated BOOLEAN DEFAULT FALSE,
    region VARCHAR(100) DEFAULT 'GERAL'
);

ALTER TABLE device_metrics ADD COLUMN IF NOT EXISTS simulated BOOLEAN DEFAULT FALSE;
ALTER TABLE device_metrics ADD COLUMN IF NOT EXISTS region VARCHAR(100) DEFAULT 'GERAL';

-- Converter em Hypertable para escalabilidade (particionamento por tempo)
SELECT create_hypertable('device_metrics', 'time', if_not_exists => TRUE);

-- Tabela de Alertas/Triggers
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    serial_number VARCHAR(100) NOT NULL,
    severity VARCHAR(20), -- INFO, WARNING, CRITICAL
    type VARCHAR(50), -- SIGNAL_LOW, PACKET_LOSS, OFFLINE
    message TEXT,
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ
);

-- Índices para performance em consultas por dispositivo
CREATE INDEX IF NOT EXISTS idx_metrics_serial_time ON device_metrics (serial_number, time DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_serial ON alerts (serial_number) WHERE resolved = FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS uq_alerts_active_serial_type ON alerts (serial_number, type) WHERE resolved = FALSE;
