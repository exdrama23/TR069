import { injectable } from "tsyringe";
import { RedisService } from "../../../infra/redis/redis.service";

const redisService = new RedisService();

const RESET_TTL = 15 * 60;

function resetKey(email: string) {
    return `passreq:${email}` as const;
}

interface ResetRequest {
    tokenHash: string;
}

@injectable()
export class RequestResetPasswordProvider {
    async create(email: string, data: ResetRequest) {
        const key = resetKey(email);
        const result = await redisService.set(key, JSON.stringify(data), RESET_TTL);
        return !!result;
    }

    async exists(email: string) {
        const result = await redisService.exists(resetKey(email));
        return result > 0;
    }

    async find(email: string) {
        return redisService.get<ResetRequest>(resetKey(email), true);
    }

    async remove(email: string) {
        return redisService.del(resetKey(email));
    }
}
