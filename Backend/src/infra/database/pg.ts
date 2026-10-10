import { Pool } from "pg";
import { env } from "../../config/env.config";
import logger from "../../core/logger/logger";

const timescaleUrl =
    process.env.TIMESCALE_URL ||
    `postgresql://${env.PG_USER}:${env.PG_PASSWORD}@${env.PG_HOST}:${env.NODE_ENV === "test" ? "5435" : process.env.PG_PORT || "5435"}/${env.PG_DATABASE}`;

export const metricsPool = new Pool({
    connectionString: timescaleUrl,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

metricsPool.on("error", err => {
    logger.error({ error: err }, "Unexpected error on idle PostgreSQL client");
});
