import { Registry, collectDefaultMetrics } from "prom-client";
import { env } from "../../config/env.config";

/**
 * Registry único de métricas Prometheus.
 * Inclui métricas padrão do processo (CPU, memória, event loop, GC).
 */
export const metricsRegistry = new Registry();

metricsRegistry.setDefaultLabels({
    service: "tr069-backend",
    env: env.NODE_ENV,
});

collectDefaultMetrics({ register: metricsRegistry });
