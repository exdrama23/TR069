import { Counter, Histogram } from "prom-client";
import { metricsRegistry } from "./metrics.registry";

const register = metricsRegistry;

/** Requisições HTTP por método, rota (template) e status. */
export const apiRequestsTotal = new Counter({
    name: "api_requests_total",
    help: "Total de requisições HTTP por rota e status.",
    labelNames: ["method", "route", "status"],
    registers: [register],
});

/** Duração das requisições HTTP (para p50/p95/p99 no Grafana). */
export const apiRequestDuration = new Histogram({
    name: "api_request_duration_seconds",
    help: "Duração das requisições HTTP em segundos.",
    labelNames: ["method", "route"],
    buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [register],
});

/** Jobs BullMQ concluídos por fila. */
export const workerJobsCompleted = new Counter({
    name: "worker_jobs_completed_total",
    help: "Total de jobs BullMQ concluídos por fila.",
    labelNames: ["queue"],
    registers: [register],
});

/** Jobs BullMQ falhados por fila. */
export const workerJobsFailed = new Counter({
    name: "worker_jobs_failed_total",
    help: "Total de jobs BullMQ falhados por fila.",
    labelNames: ["queue"],
    registers: [register],
});

/** Chamadas ao NBI do GenieACS por operação e resultado. */
export const genieacsRequestsTotal = new Counter({
    name: "genieacs_requests_total",
    help: "Total de chamadas ao GenieACS NBI por operação e status.",
    labelNames: ["operation", "status"],
    registers: [register],
});

/** Duração das chamadas ao NBI do GenieACS. */
export const genieacsRequestDuration = new Histogram({
    name: "genieacs_request_duration_seconds",
    help: "Duração das chamadas ao GenieACS NBI em segundos.",
    labelNames: ["operation"],
    buckets: [0.1, 0.5, 1, 2.5, 5, 10, 30],
    registers: [register],
});

/** Verificações do ciclo de monitoramento por status apurado. */
export const monitoringChecksTotal = new Counter({
    name: "monitoring_checks_total",
    help: "Total de verificações de monitoramento por status.",
    labelNames: ["status"],
    registers: [register],
});
