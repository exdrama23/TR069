import { injectable } from "tsyringe";
import { RedisService } from "../../../infra/redis/redis.service";

const defaultRedisService = new RedisService();

const PRE_CREATE_TTL = 10 * 60;
const TIMEOUT_TTL = 30;
const BLOCK_TTL = 20 * 60;
const LOCK_TTL = 10;
export const PRE_CREATE_MAX_ATTEMPTS = 5;

function preCreateKey(email: string) {
    return `pre-create:${email}` as const;
}

function preCreateLockKey(email: string) {
    return `pre-create:${email}:lock` as const;
}

function preCreateAttemptsKey(email: string) {
    return `pre-create:${email}:attempts` as const;
}

function preCreateBlockKey(email: string) {
    return `pre-create:${email}:block` as const;
}

function preCreateTimeoutKey(email: string) {
    return `pre-create:${email}:timeout` as const;
}

export interface PreCreateData {
    usuario: {
        name: string;
        email: string;
        password: string;
    };
    confirmTokenHash: string;
    codigoHash: string;
}

@injectable()
export class PreCreateUsuarioProvider {
    private readonly redis: RedisService;

    constructor(redis: RedisService = defaultRedisService) {
        this.redis = redis;
    }

    async save(data: PreCreateData) {
        const lockKey = preCreateLockKey(data.usuario.email);
        const lockAcquired = await this.redis.setNx(lockKey, "1", LOCK_TTL);
        if (!lockAcquired) return false;

        try {
            const key = preCreateKey(data.usuario.email);
            const saved = await this.redis.set(key, JSON.stringify(data), PRE_CREATE_TTL);
            if (!saved) return false;

            await this.redis.set(preCreateTimeoutKey(data.usuario.email), "1", TIMEOUT_TTL);

            return true;
        } finally {
            await this.redis.del(lockKey);
        }
    }

    async find(email: string) {
        return this.redis.get<PreCreateData>(preCreateKey(email), true);
    }

    async verifyState(email: string) {
        const [exists, blockExists] = await Promise.all([
            this.redis.exists(preCreateKey(email)),
            this.redis.exists(preCreateBlockKey(email)),
        ]);

        return {
            emailExists: exists > 0,
            blockExists: blockExists > 0,
        };
    }

    async verifyTimeout(email: string) {
        const ttl = await this.redis.ttl(preCreateTimeoutKey(email));
        return ttl > 0 ? ttl : 0;
    }

    async incrementAttempts(email: string) {
        const key = preCreateAttemptsKey(email);
        const attempts = await this.redis.incr(key);
        await this.redis.expire(key, BLOCK_TTL);
        return attempts;
    }

    async block(email: string) {
        await this.redis.set(preCreateBlockKey(email), "1", BLOCK_TTL);
    }

    async delete(email: string) {
        const keys = [
            preCreateKey(email),
            preCreateAttemptsKey(email),
            preCreateBlockKey(email),
            preCreateTimeoutKey(email),
            preCreateLockKey(email),
        ];
        return this.redis.del(...keys);
    }
}
