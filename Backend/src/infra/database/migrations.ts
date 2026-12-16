import { metricsPool } from "./pg";
import logger from "../../core/logger/logger";

export const METRICS_SCHEMA_SQL = `
      ALTER TABLE device_metrics ADD COLUMN IF NOT EXISTS simulated BOOLEAN DEFAULT FALSE;
      ALTER TABLE device_metrics ADD COLUMN IF NOT EXISTS region VARCHAR(100) DEFAULT 'GERAL';
      DELETE FROM alerts a
      USING alerts b
      WHERE a.resolved = FALSE
        AND b.resolved = FALSE
        AND a.serial_number = b.serial_number
        AND a.type = b.type
        AND a.id < b.id;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_alerts_active_serial_type ON alerts (serial_number, type) WHERE resolved = FALSE;
    `;

export async function ensureMetricsSchema(): Promise<void> {
    try {
        await metricsPool.query(METRICS_SCHEMA_SQL);
        logger.info("TimescaleDB metrics schema verified");
    } catch (err) {
        logger.warn({ err }, "Could not verify TimescaleDB metrics schema — timescale may not be available");
    }
}
