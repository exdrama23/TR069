import { injectable } from "tsyringe";
import { RedisService } from "../../../infra/redis/redis.service";

const redisService = new RedisService();

const PRE_CREATE_TTL = 10 * 60;
const TIMEOUT_TTL = 30;
const BLOCK_TTL = 20 * 60;
const LOCK_TTL = 10;
const MAX_ATTEMPTS = 5;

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

interface PreCreateData {
    usuario: {
        name: string;
        email: string;
        password: string;
        accessLevelId?: string;
    };
    confirmTokenHash: string;
    codigoHash: string;
}

@injectable()
export class PreCreateUsuarioProvider {
    async save(data: PreCreateData) {
        const lockAcquired = await redisService.set(preCreateLockKey(data.usuario.email), "1", LOCK_TTL);
        if (!lockAcquired) return false;

        try {
            const key = preCreateKey(data.usuario.email);
            const saved = await redisService.set(key, JSON.stringify(data), PRE_CREATE_TTL);
            if (!saved) return false;

            await redisService.set(preCreateTimeoutKey(data.usuario.email), "1", TIMEOUT_TTL);

            return true;
        } finally {
            await redisService.del(preCreateLockKey(data.usuario.email));
        }
    }

    async find(email: string) {
        return redisService.get<PreCreateData>(preCreateKey(email), true);
    }

    async verifyState(email: string) {
        const [exists, blockExists] = await Promise.all([
            redisService.exists(preCreateKey(email)),
            redisService.exists(preCreateBlockKey(email)),
        ]);

        return {
            emailExists: exists > 0,
            blockExists: blockExists > 0,
        };
    }

    async verifyTimeout(email: string) {
        const ttl = await redisService.ttl(preCreateTimeoutKey(email));
        return ttl > 0 ? ttl : 0;
    }

    async incrementAttempts(email: string) {
        const key = preCreateAttemptsKey(email);
        const attempts = await redisService.incr(key);
        await redisService.expire(key, BLOCK_TTL);
        return attempts;
    }

    async block(email: string) {
        await redisService.set(preCreateBlockKey(email), "1", BLOCK_TTL);
    }

    async delete(email: string) {
        const keys = [
            preCreateKey(email),
            preCreateAttemptsKey(email),
            preCreateBlockKey(email),
            preCreateTimeoutKey(email),
            preCreateLockKey(email),
        ];
        return redisService.del(...keys);
    }
}
