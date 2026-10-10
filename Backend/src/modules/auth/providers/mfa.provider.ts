import { injectable } from "tsyringe";
import { RedisService } from "../../../infra/redis/redis.service";

const redisService = new RedisService();

const MFA_CREDENTIALS_TTL = 10 * 60;
export const MFA_MAX_ATTEMPTS = 5;
const MFA_ATTEMPTS_TTL = 15 * 60;

interface MfaSession {
    email: string;
    role: string;
    codeHash: string;
}

function mfaSessionKey(mfaTokenHash: string) {
    return `mfa:ses:${mfaTokenHash}` as const;
}

function mfaAttemptsKey(mfaTokenHash: string) {
    return `mfa:attempts:${mfaTokenHash}` as const;
}

@injectable()
export class MfaProvider {
    async saveCredentials(email: string, role: string, mfaTokenHash: string, codeHash: string) {
        const session: MfaSession = { email, role, codeHash };
        await redisService.set(mfaSessionKey(mfaTokenHash), JSON.stringify(session), MFA_CREDENTIALS_TTL);
    }

    async consumeCredentials(mfaTokenHash: string, codeHash: string) {
        const raw = await redisService.getdel(mfaSessionKey(mfaTokenHash), false);
        if (!raw) return null;

        const session: MfaSession = JSON.parse(raw);
        if (session.codeHash !== codeHash) return null;

        return { email: session.email, role: session.role };
    }

    // Limita brute-force do código de 8 dígitos mesmo distribuído por IPs.
    async incrementAttempts(mfaTokenHash: string): Promise<number> {
        const key = mfaAttemptsKey(mfaTokenHash);
        const attempts = await redisService.incr(key);
        if (attempts === 1) {
            await redisService.expire(key, MFA_ATTEMPTS_TTL);
        }
        return attempts;
    }

    async isBlocked(mfaTokenHash: string): Promise<boolean> {
        const attempts = await redisService.get<number>(mfaAttemptsKey(mfaTokenHash), true);
        return (attempts ?? 0) >= MFA_MAX_ATTEMPTS;
    }

    async clearAttempts(mfaTokenHash: string): Promise<void> {
        await redisService.del(mfaAttemptsKey(mfaTokenHash));
    }

    async destroySession(mfaTokenHash: string): Promise<void> {
        await redisService.del(mfaSessionKey(mfaTokenHash));
    }
}
