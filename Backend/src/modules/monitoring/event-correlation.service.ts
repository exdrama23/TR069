import NotificationService from "../notification/notification.service";
import logger from "../../core/logger/logger";
import { metricsPool as pool } from "../../infra/database/pg";

class EventCorrelation {
    static async checkRegionalOutage(region: string = "GERAL") {
        try {
            const result = await pool.query(
                `SELECT COUNT(DISTINCT serial_number) as offline_count
         FROM device_metrics
         WHERE status = 'Offline'
         AND time > NOW() - INTERVAL '5 minutes'
         AND packet_loss_pct = 100`,
            );

            const count = parseInt(result.rows[0].offline_count);

            if (count >= 2) {
                await NotificationService.sendRegionalAlert(region, count);

                await pool.query(
                    `INSERT INTO alerts (serial_number, severity, type, message)
           VALUES ($1, 'CRITICAL', 'REGIONAL_OUTAGE', $2)`,
                    [
                        "SYSTEM_CORRELATION",
                        `Detectado incidente regional em ${region}. Queda de ${count} dispositivos.`,
                    ],
                );
            }
        } catch (err) {
            logger.error({ error: err, region }, "[EventCorrelation] Erro na análise regional");
        }
    }
}

export default EventCorrelation;
