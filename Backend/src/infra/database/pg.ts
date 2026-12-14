import { Pool } from "pg";
import { env, type EnvConfig } from "../../config/env.config";
import logger from "../../core/logger/logger";

export function resolveTimescaleUrl(
    config: Pick<EnvConfig, "TIMESCALE_URL" | "PG_USER" | "PG_PASSWORD" | "PG_HOST" | "PG_PORT" | "PG_DATABASE">,
): string {
    return (
        config.TIMESCALE_URL ||
        `postgresql://${config.PG_USER}:${config.PG_PASSWORD}@${config.PG_HOST}:${config.PG_PORT}/${config.PG_DATABASE}`
    );
}

const timescaleUrl = resolveTimescaleUrl(env);

export const metricsPool = new Pool({
    connectionString: timescaleUrl,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

metricsPool.on("error", err => {
    logger.error({ error: err }, "Unexpected error on idle PostgreSQL client");
});
