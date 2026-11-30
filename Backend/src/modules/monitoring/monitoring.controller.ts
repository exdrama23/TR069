import type { Request, Response } from "express";
import axios from "axios";
import { env } from "../../config/env.config";
import logger from "../../core/logger/logger";
import { metricsPool as pool } from "../../infra/database/pg";
import { success } from "../../core/utils/response";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { ValidationError } from "../../core/utils/errorClasses";

export class MonitoringController {
    @Auth()
    @RequirePermissions(PERMISSIONS.MONITORING_VIEW)
    static async getIntegrationsHealth(req: Request, res: Response) {
        const checkStatus = async (url: string) => {
            try {
                await axios.get(url, { timeout: 3000 });
                return "Conectado";
            } catch {
                return "Desconectado";
            }
        };

        const [genie, ixc] = await Promise.all([checkStatus(env.GENIEACS_URL), checkStatus(env.IXC_URL)]);

        return success(res, [
            { name: "GenieACS", status: genie },
            { name: "IXC Soft", status: ixc },
        ]);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.MONITORING_VIEW)
    static async getHistory(req: Request, res: Response) {
        const { serialNumber } = req.params;
        const { interval = "1 hour", range } = req.query;

        if (!serialNumber) throw new ValidationError("Número de série é obrigatório");

        const validInterval =
            typeof interval === "string" && /^\d+\s+(hour|hours|day|days)$/.test(interval) ? interval : "1 hour";
        const validRange =
            typeof range === "string" && /^\d+\s+(hour|hours|day|days)$/.test(range) ? range : "24 hours";

        // Parse interval to PostgreSQL format: "1 hour" -> "1 hour", "24 hours" -> "24 hours"
        const intervalParts = validRange.trim().split(/\s+/);
        const intervalValue = parseInt(intervalParts[0] || "24", 10);
        const intervalUnit = (intervalParts[1] || "hours").replace(/s$/, ""); // Remove plural 's'
        const pgInterval = `${intervalValue} ${intervalUnit}`;

        const querySimulated = `SELECT 
        time_bucket(CAST($2 AS interval), time) AS bucket,
        AVG(latency_ms) as latency,
        AVG(packet_loss_pct) as packet_loss,
        AVG(rx_signal_dbm) as rx_signal,
        BOOL_OR(simulated) as has_simulated
     FROM device_metrics
     WHERE serial_number = $1
     AND time > NOW() - CAST($3 AS interval)
     GROUP BY bucket
     ORDER BY bucket ASC`;

        const queryBase = `SELECT 
        time_bucket(CAST($2 AS interval), time) AS bucket,
        AVG(latency_ms) as latency,
        AVG(packet_loss_pct) as packet_loss,
        AVG(rx_signal_dbm) as rx_signal
     FROM device_metrics
     WHERE serial_number = $1
     AND time > NOW() - CAST($3 AS interval)
     GROUP BY bucket
     ORDER BY bucket ASC`;

        let result;
        try {
            result = await pool.query(querySimulated, [serialNumber, validInterval, pgInterval]);
        } catch (err: unknown) {
            const code = err && typeof err === "object" && "code" in err ? (err as { code?: string }).code : undefined;
            if (code === "42703") {
                result = await pool.query(queryBase, [serialNumber, validInterval, pgInterval]);
            } else {
                throw err;
            }
        }

        const rows = result.rows.map((row: Record<string, unknown>) => ({
            ...row,
            has_simulated: row.has_simulated ?? false,
        }));
        return success(res, rows);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.MONITORING_VIEW)
    static async getActiveAlerts(req: Request, res: Response) {
        const result = await pool.query("SELECT * FROM alerts WHERE resolved = FALSE ORDER BY time DESC LIMIT 50");
        return success(res, result.rows);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.MONITORING_VIEW)
    static async getSummary(req: Request, res: Response) {
        const result = await pool.query(`
      SELECT 
        COUNT(*) as total_devices,
        COUNT(*) FILTER (WHERE status = 'Online') as online_count,
        COUNT(*) FILTER (WHERE status = 'Warning') as warning_count,
        COUNT(*) FILTER (WHERE status = 'Offline') as offline_count
      FROM (
        SELECT DISTINCT ON (serial_number) status 
        FROM device_metrics 
        ORDER BY serial_number, time DESC
      ) sub
    `);
        return success(res, result.rows[0]);
    }
}
