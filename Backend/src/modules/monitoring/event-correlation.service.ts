import NotificationService from "../notification/notification.service";
import logger from "../../core/logger/logger";
import { metricsPool as pool } from "../../infra/database/pg";
import { RedisService } from "../../infra/redis/redis.service";

const REGIONAL_OUTAGE_COOLDOWN_SECONDS = 300;
const defaultRedisService = new RedisService();
const localCooldowns = new Map<string, number>();

export interface EventCorrelationDeps {
    query?: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
    acquireCooldown?: (region: string, ttlSeconds: number) => Promise<boolean>;
    sendRegionalAlert?: (region: string, offlineCount: number) => Promise<void>;
}

export function resetRegionalCooldowns(): void {
    localCooldowns.clear();
}

async function defaultAcquireCooldown(region: string, ttlSeconds: number): Promise<boolean> {
    const key = `regional-outage:cooldown:${region}`;
    try {
        return await defaultRedisService.setNx(key, "1", ttlSeconds);
    } catch {
        const now = Date.now();
        const expiresAt = localCooldowns.get(region) ?? 0;
        if (expiresAt > now) return false;
        localCooldowns.set(region, now + ttlSeconds * 1000);
        return true;
    }
}

class EventCorrelation {
    static async checkRegionalOutage(region: string = "GERAL", deps: EventCorrelationDeps = {}): Promise<boolean> {
        const query = deps.query ?? ((sql: string, params?: unknown[]) => pool.query(sql, params));
        const acquireCooldown = deps.acquireCooldown ?? defaultAcquireCooldown;
        const sendRegionalAlert = deps.sendRegionalAlert ?? NotificationService.sendRegionalAlert.bind(NotificationService);

        try {
            const result = await query(
                `SELECT COUNT(DISTINCT serial_number) as offline_count
         FROM device_metrics
         WHERE status = 'Offline'
         AND region = $1
         AND time > NOW() - INTERVAL '5 minutes'
         AND packet_loss_pct = 100`,
                [region],
            );

            const count = parseInt(String(result.rows[0]?.offline_count ?? "0"), 10);

            if (count >= 2) {
                const acquired = await acquireCooldown(region, REGIONAL_OUTAGE_COOLDOWN_SECONDS);
                if (!acquired) return false;

                await sendRegionalAlert(region, count);

                await query(
                    `INSERT INTO alerts (serial_number, severity, type, message)
           VALUES ($1, 'CRITICAL', 'REGIONAL_OUTAGE', $2)
           ON CONFLICT (serial_number, type) WHERE resolved = FALSE DO NOTHING`,
                    [
                        `SYSTEM_CORRELATION:${region}`,
                        `Detectado incidente regional em ${region}. Queda de ${count} dispositivos.`,
                    ],
                );
                return true;
            }
            return false;
        } catch (err) {
            logger.error({ error: err, region }, "[EventCorrelation] Erro na análise regional");
            return false;
        }
    }
}

export default EventCorrelation;
