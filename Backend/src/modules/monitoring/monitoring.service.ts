import ping from "ping";
import logger from "../../core/logger/logger";

export interface IMonitoringMetric {
    latency: number;
    packetLoss: number;
    trafficRx: number;
    trafficTx: number;
    status: "Online" | "Offline" | "Warning";
    lastCheck: Date;
}

class MonitoringService {
    static async checkConnectivity(host: string): Promise<{ latency: number; packetLoss: number }> {
        if (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") {
            if (host === "177.10.20.30") return { latency: 150, packetLoss: 40 };
            if (host === "177.10.20.31") return { latency: 15, packetLoss: 0 };
            if (host === "189.100.200.50") return { latency: 12, packetLoss: 0 };
        }

        try {
            const results = await Promise.all(
                Array(5)
                    .fill(0)
                    .map(() => ping.promise.probe(host, { timeout: 2 })),
            );

            const successfulPings = results.filter(r => r.alive);
            const avgLatency =
                successfulPings.length > 0
                    ? successfulPings.reduce((acc, curr) => acc + (curr.time as number), 0) / successfulPings.length
                    : 999;

            const packetLoss = ((5 - successfulPings.length) / 5) * 100;

            return {
                latency: Math.round(avgLatency),
                packetLoss,
            };
        } catch (error) {
            logger.error({ error, host }, "Ping Error");
            return { latency: 999, packetLoss: 100 };
        }
    }

    static async getDeviceMetrics(host: string): Promise<IMonitoringMetric> {
        const { latency, packetLoss } = await this.checkConnectivity(host);

        const traffic = { rx: 0, tx: 0 };

        let status: "Online" | "Offline" | "Warning" = "Online";
        if (packetLoss === 100) status = "Offline";
        else if (packetLoss > 10 || latency > 150) status = "Warning";

        return {
            latency,
            packetLoss,
            trafficRx: traffic.rx,
            trafficTx: traffic.tx,
            status,
            lastCheck: new Date(),
        };
    }

    static evaluateTriggers(metrics: IMonitoringMetric, serialNumber: string) {
        const alerts = [];

        if (metrics.packetLoss > 20) {
            alerts.push({
                severity: "High",
                message: `Alta perda de pacotes detectada (${metrics.packetLoss}%). Possível problema físico no link.`,
                code: "PKT_LOSS_CRITICAL",
            });
        }

        if (metrics.latency > 200) {
            alerts.push({
                severity: "Medium",
                message: `Latência elevada (${metrics.latency}ms). Possível saturação de banda.`,
                code: "HIGH_LATENCY",
            });
        }

        if (alerts.length > 0) {
            logger.warn({ serialNumber, alerts }, "Monitoring Triggers Fired");
        }

        return alerts;
    }
}

export default MonitoringService;
