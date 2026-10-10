import { injectable } from "tsyringe";
import { RedisService } from "../../../infra/redis/redis.service";
import User from "../../user/user.model";
import type { Session } from "../entities/session.entity";

const redisService = new RedisService();

const SESSION_TTL_REMEMBER_ME = 7 * 24 * 60 * 60;
const SESSION_TTL_DONT_REMEMBER_ME = 2 * 60 * 60;
// TTL longo para o cache da tokenVersion: cobre com folga a vida de qualquer
// access token (15min) e mantém a revogação válida mesmo após o TTL expirar.
// Acesso quebrado por 30 dias é aceitável, pois o usuário terá que logar novamente e receberá a nova tokenVersion.
const TOKEN_VERSION_TTL = 30 * 24 * 60 * 60;

function refreshKey(refreshTokenHash: string) {
    return `ses:refresh:${refreshTokenHash}` as const;
}

function sessionsKey(userId: string) {
    return `ses:user:${userId}:sessions` as const;
}

function sessionIdKey(sessionId: string) {
    return `ses:session:${sessionId}` as const;
}

function userTokenVersionKey(userId: string) {
    return `ses:user:${userId}:token-version` as const;
}

@injectable()
export class SessionProvider {
    async create(userId: string, refreshTokenHash: string, session: Session) {
        const resolvedTTL = session.rememberMe ? SESSION_TTL_REMEMBER_ME : SESSION_TTL_DONT_REMEMBER_ME;

        const pipeline = redisService.multi();

        pipeline.set(refreshKey(refreshTokenHash), JSON.stringify(session), "EX", resolvedTTL);
        pipeline.set(sessionIdKey(session.id), refreshTokenHash, "EX", resolvedTTL);
        pipeline.sadd(sessionsKey(userId), refreshTokenHash);
        pipeline.expire(sessionsKey(userId), 7 * 24 * 60 * 60); // Maximiza a sobrevida do set
        // Mantém o cache da tokenVersion aquecido — evita hit no MongoDB por request
        pipeline.set(userTokenVersionKey(userId), session.tokenVersion, "EX", TOKEN_VERSION_TTL);

        await pipeline.exec();
    }

    async consume(refreshTokenHash: string) {
        const result = await redisService.getdel<Session>(refreshKey(refreshTokenHash), true);

        if (!result) return result;

        const pipeline = redisService.multi();

        pipeline.srem(sessionsKey(result.userId), refreshTokenHash);
        pipeline.del(sessionIdKey(result.id));

        await pipeline.exec();

        return result;
    }

    async findByUserId(userId: string) {
        const sessionsKeys = await redisService.smembers(sessionsKey(userId), false);

        if (sessionsKeys.length === 0) return [];

        const sessions = await redisService.mget<Session>(
            sessionsKeys.map(key => refreshKey(key)),
            true,
        );

        const foundSessions: Session[] = [];
        const notFoundedKeys: string[] = [];

        sessions.forEach((ses, idx) => {
            if (ses) {
                foundSessions.push(ses);
            } else {
                notFoundedKeys.push(sessionsKeys[idx]!);
            }
        });

        if (notFoundedKeys.length > 0) {
            await redisService.srem(sessionsKey(userId), ...notFoundedKeys);
        }

        return foundSessions;
    }

    async findBySessionId(sessionId: string) {
        const refreshHash = await redisService.get(sessionIdKey(sessionId), false);
        if (!refreshHash) return null;
        return redisService.get<Session>(refreshKey(refreshHash), true);
    }

    async deleteBySessionIdAndUserId(sessionId: string, userId: string) {
        const refreshHash = await redisService.get(sessionIdKey(sessionId), false);
        if (!refreshHash) return false;

        const session = await redisService.get<Session>(refreshKey(refreshHash), true);
        if (!session || session.userId !== userId) return false;

        const pipeline = redisService.multi();

        pipeline.srem(sessionsKey(session.userId), refreshHash);
        pipeline.del(sessionIdKey(session.id), refreshKey(refreshHash));

        await pipeline.exec();

        return true;
    }

    async invalidateAllByUserId(userId: string, newTokenVersion: number) {
        const userSessionsKey = sessionsKey(userId);

        const sessionsKeys = await redisService.smembers(userSessionsKey, false);

        if (sessionsKeys.length === 0) {
            await redisService.set(userTokenVersionKey(userId), newTokenVersion, TOKEN_VERSION_TTL);
            return [];
        }

        const refreshKeysMapped = sessionsKeys.map(key => refreshKey(key));

        const sessions = await redisService.mget<Session>(refreshKeysMapped, true);

        const foundSessionsIds = sessions.filter((ses): ses is Session => !!ses).map(ses => ses.id);

        const sessionIdKeysMapped = foundSessionsIds.map(id => sessionIdKey(id));

        const pipeline = redisService.multi();

        pipeline.del(userSessionsKey, ...refreshKeysMapped, ...sessionIdKeysMapped);
        pipeline.set(userTokenVersionKey(userId), newTokenVersion, "EX", TOKEN_VERSION_TTL);

        await pipeline.exec();

        return foundSessionsIds;
    }

    /**
     * Retorna a tokenVersion corrente do usuário com cache:
     * 1. Redis (rápido, TTL de 30 dias) — caminho quente de toda request;
     * 2. miss → MongoDB (fonte da verdade durável) e repopula o cache.
     * Retorna null apenas quando o usuário não existe — token deve ser rejeitado.
     */
    async getTokenVersion(userId: string): Promise<number | null> {
        const cached = await redisService.get<number>(userTokenVersionKey(userId), true);
        if (cached !== null && typeof cached === "number") {
            return cached;
        }

        const user = await User.findById(userId).select("tokenVersion").lean();
        if (!user) return null;

        await redisService.set(userTokenVersionKey(userId), user.tokenVersion, TOKEN_VERSION_TTL);
        return user.tokenVersion;
    }
}
