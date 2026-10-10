import { metricsPool } from "./pg";
import logger from "../../core/logger/logger";

export async function ensureMetricsSchema(): Promise<void> {
    try {
        await metricsPool.query(`
      ALTER TABLE device_metrics ADD COLUMN IF NOT EXISTS simulated BOOLEAN DEFAULT FALSE;
    `);
        logger.info("TimescaleDB metrics schema verified");
    } catch (err) {
        logger.warn({ err }, "Could not verify TimescaleDB metrics schema — timescale may not be available");
    }
}
