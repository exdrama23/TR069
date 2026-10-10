import { inject, injectable } from "tsyringe";
import { createHash } from "crypto";
import { RedisService } from "../redis/redis.service";
import type { CpeEntity } from "../../modules/cpe/entities/cpe.entity";
import logger from "../../core/logger/logger";

@injectable()
export class CpeCache {
    private prefix = "cpe:query:cache";
    private get listPrefix(): string {
        return `${this.prefix}:list`;
    }
    private get byIdPrefix(): string {
        return `${this.prefix}:id`;
    }
    /** SET auxiliar para rastrear keys de list (alternativa a KEYS quando disponível) */
    private get listIndexKey(): string {
        return `${this.prefix}:list:index`;
    }

    constructor(@inject(RedisService) private readonly redis: RedisService) {}

    /**
     * Build determinístico de key para list params:
     * ordena keys, JSON.stringify e hash SHA256 (evita keys gigantes e colisões)
     */
    buildListKey(params: Record<string, unknown>): string {
        const sortedKeys = Object.keys(params as Record<string, unknown>).sort();
        const sorted: Record<string, unknown> = {};
        for (const k of sortedKeys) {
            sorted[k] = (params as Record<string, unknown>)[k];
        }
        const json = JSON.stringify(sorted);
        // se vazio, retorna 'all' para legibilidade
        if (json === "{}") return "all";
        return createHash("sha256").update(json).digest("hex");
    }

    async getListCache(key: string): Promise<CpeEntity[] | null> {
        try {
            const fullKey = `${this.listPrefix}:${key}`;
            const data = await this.redis.get<CpeEntity[]>(fullKey, true);
            return data as CpeEntity[] | null;
        } catch (err) {
            logger.warn({ err, key }, "[CpeCache] getListCache failed, fallback to DB");
            return null;
        }
    }

    async setListCache(key: string, data: CpeEntity[], ttlSec = 30): Promise<void> {
        try {
            const fullKey = `${this.listPrefix}:${key}`;
            await this.redis.set(fullKey, JSON.stringify(data), ttlSec);
            // rastreia key no index SET para invalidação sem KEYS (opcional)
            try {
                await this.redis.sadd(this.listIndexKey, fullKey);
            } catch {
                // ignore index failure
            }
        } catch (err) {
            logger.warn({ err, key }, "[CpeCache] setListCache failed");
        }
    }

    async invalidateListCache(): Promise<void> {
        try {
            // tenta via index SET primeiro (evita KEYS bloqueante)
            let keys: string[] = [];
            try {
                keys = await this.redis.smembers(this.listIndexKey, false);
            } catch {
                keys = [];
            }

            if (keys.length > 0) {
                await this.redis.del(...keys);
                // limpa index
                try {
                    await this.redis.del(this.listIndexKey);
                } catch {
                    // ignore
                }
                return;
            }

            // fallback para KEYS pattern se SET vazio (compatibilidade)
            const pattern = `${this.listPrefix}:*`;
            const found = await this.redis.keys(pattern);
            if (found.length > 0) {
                await this.redis.del(...found);
            }
        } catch (err) {
            logger.warn({ err }, "[CpeCache] invalidateListCache failed");
        }
    }

    async getByIdCache(id: string): Promise<CpeEntity | null> {
        try {
            const fullKey = `${this.byIdPrefix}:${id}`;
            const data = await this.redis.get<CpeEntity>(fullKey, true);
            return data as CpeEntity | null;
        } catch (err) {
            logger.warn({ err, id }, "[CpeCache] getByIdCache failed");
            return null;
        }
    }

    async setByIdCache(id: string, data: CpeEntity, ttlSec = 30): Promise<void> {
        try {
            const fullKey = `${this.byIdPrefix}:${id}`;
            await this.redis.set(fullKey, JSON.stringify(data), ttlSec);
        } catch (err) {
            logger.warn({ err, id }, "[CpeCache] setByIdCache failed");
        }
    }

    async invalidateById(id: string): Promise<void> {
        try {
            const fullKey = `${this.byIdPrefix}:${id}`;
            await this.redis.del(fullKey);
        } catch (err) {
            logger.warn({ err, id }, "[CpeCache] invalidateById failed");
        }
    }
}

export default CpeCache;
