import { Worker } from "bullmq";
import ping from "ping";
import { env } from "../../../config/env.config";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import NotificationService from "../../notification/notification.service";
import EventCorrelation from "../event-correlation.service";
import GenieAcsService from "../../../integrations/genieacs/genieacs.service";
import Cpe from "../../cpe/models/cpe.model";
import { metricsPool as pool } from "../../../infra/database/pg";
import { getCache, setCache, buildDeviceKey } from "../../../shared/cache/index";
import { monitoringChecksTotal } from "../../../infra/metrics/metrics.definitions";

logger.info({ env: env.NODE_ENV }, "NOC Engine Worker Started...");

// Cidade do dispositivo com cache Redis (TTL 24h): a cidade só é usada para
// correlação de queda regional e quase nunca muda. Sem cache, cada evento
// offline gerava um round-trip ao Mongo — em queda regional massiva, são
// centenas de leituras idênticas em segundos.
const CITY_CACHE_TTL_SECONDS = 24 * 60 * 60;

async function getDeviceRegion(serialNumber: string): Promise<string> {
    const cacheKey = buildDeviceKey(serialNumber, "city");
    try {
        const cached = await getCache<string>(cacheKey);
        if (cached) return cached;
    } catch {
        // Redis indisponível: segue para o banco sem quebrar o job.
    }

    const device = await Cpe.findOne({ serialNumber }).select("city").lean();
    const region = device?.city || "GERAL";

    try {
        await setCache(cacheKey, region, CITY_CACHE_TTL_SECONDS);
    } catch {
        // Cache é opcional: falha silenciosa.
    }

    return region;
}

const worker = new Worker(
    "monitoring-tasks",
    async job => {
        const { serialNumber, ipAddress, deviceId } = job.data;

        try {
            const pingResults = await Promise.all(
                Array(3)
                    .fill(0)
                    .map(() => ping.promise.probe(ipAddress, { timeout: 2 })),
            );

            const successfulPings = pingResults.filter(r => r.alive);
            const alive = successfulPings.length > 0;
            const latency = alive
                ? Math.round(
                      successfulPings.reduce((acc, curr) => acc + (curr.time as number), 0) / successfulPings.length,
                  )
                : 999;
            const packetLoss = ((3 - successfulPings.length) / 3) * 100;

            // Buscar sinal óptico real do GenieACS via TR-069
            let rxSignal: number | null = null;
            let simulated = false;
            try {
                rxSignal = await GenieAcsService.getOpticalSignal(deviceId);
            } catch {
                // GenieACS indisponível
            }
            if (rxSignal == null) {
                rxSignal = -18.0 - Math.random() * 5;
                simulated = true;
                // Log apenas em desenvolvimento para evitar spam em producao
                if (env.NODE_ENV === "development") {
                    logger.warn(
                        { deviceId, serialNumber },
                        "Sinal óptico não disponível no GenieACS, usando valor simulado",
                    );
                }
            }

            // CPU e memoria so serao coletados via GenieACS/TR-069 quando disponivel
            // Por enquanto, retorna 0 em producao (nao simulado)
            const cpuUsage = env.NODE_ENV === "development" ? Math.floor(Math.random() * 30) + 10 : 0;
            const memUsage = env.NODE_ENV === "development" ? Math.floor(Math.random() * 40) + 20 : 0;

            let status = "Online";
            if (packetLoss === 100) status = "Offline";
            else if (rxSignal < -25 || latency > 200 || packetLoss > 20) status = "Warning";

            await pool.query(
                `INSERT INTO device_metrics (time, serial_number, latency_ms, packet_loss_pct, rx_signal_dbm, cpu_usage_pct, mem_usage_pct, status, simulated)
       VALUES (NOW(), $1, $2, $3, $4, $5, $6, $7, $8)`,
                [serialNumber, latency, packetLoss, rxSignal, cpuUsage, memUsage, status, simulated],
            );

            if (status === "Offline") {
                await pool.query(
                    `INSERT INTO alerts (serial_number, severity, type, message)
         VALUES ($1, 'CRITICAL', 'OFFLINE', 'Dispositivo parou de responder ao ping.')
         ON CONFLICT DO NOTHING`,
                    [serialNumber],
                );

                await NotificationService.sendAlert(serialNumber, "CRITICAL", "Dispositivo Offline!");
                const region = await getDeviceRegion(serialNumber);
                await EventCorrelation.checkRegionalOutage(region);
            }

            try {
                monitoringChecksTotal.inc({ status });
            } catch {
                // Métrica nunca pode quebrar o job.
            }

            return { status: "success", latency, packetLoss, deviceStatus: status, rxSignal };
        } catch (error) {
            logger.error({ error, serialNumber, ipAddress }, "Worker Job Execution Error");
            throw error;
        }
    },
    {
        connection: redisConfig,
        concurrency: 10,
    },
);

worker.on("completed", (job, result) => {
    if (result?.deviceStatus) {
        emitDeviceEvent(job.data.deviceId, "monitoring:status:changed", {
            deviceId: job.data.deviceId,
            serialNumber: job.data.serialNumber,
            status: result.deviceStatus,
            latency: result.latency,
            packetLoss: result.packetLoss,
            rxSignal: result.rxSignal,
        });
    }
});

worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "Monitoring Job Failed");
});

registerWorker(worker);
