import { injectable } from "tsyringe";
import { getCacheClient } from "../../shared/cache/index";

@injectable()
export class RedisService {
    private get client() {
        return getCacheClient();
    }

    async set(key: string, value: unknown, ttl?: number): Promise<"OK"> {
        const valueFormatted = typeof value === "string" ? value : JSON.stringify(value);
        if (ttl !== undefined) {
            return await this.client.set(key, valueFormatted, "EX", ttl);
        }
        return await this.client.set(key, valueFormatted);
    }

    async setNx(key: string, value: unknown, ttl: number): Promise<boolean> {
        const valueFormatted = typeof value === "string" ? value : JSON.stringify(value);
        const result = await this.client.set(key, valueFormatted, "EX", ttl, "NX");
        return result === "OK";
    }

    async get<T>(key: string, toObject: true): Promise<T | null>;
    async get(key: string, toObject: false): Promise<string | null>;
    async get(key: string, toObject: boolean): Promise<unknown> {
        const result = await this.client.get(key);
        if (result === null || !toObject) return result;
        try {
            return JSON.parse(result) as unknown;
        } catch {
            return result;
        }
    }

    async mget<T>(keys: string[], toObject: true): Promise<(T | null)[]>;
    async mget(keys: string[], toObject: false): Promise<(string | null)[]>;
    async mget(keys: string[], toObject: boolean): Promise<unknown> {
        const result = await this.client.mget(keys);
        if (!toObject) return result;
        return result.map(val => {
            if (val === null) return val;
            try {
                return JSON.parse(val) as unknown;
            } catch {
                return val;
            }
        });
    }

    async del(...keys: string[]): Promise<number> {
        return await this.client.del(...keys);
    }

    async getdel<T>(key: string, toObject: true): Promise<T | null>;
    async getdel(key: string, toObject: false): Promise<string | null>;
    async getdel(key: string, toObject: boolean): Promise<unknown> {
        const result = await this.client.getdel(key);
        if (result === null || !toObject) return result;
        try {
            return JSON.parse(result) as unknown;
        } catch {
            return result;
        }
    }

    async sadd(key: string, ...values: unknown[]): Promise<number> {
        const formatted = values.map(v => (typeof v !== "string" ? JSON.stringify(v) : v));
        return await this.client.sadd(key, ...formatted);
    }

    async srem(key: string, ...members: string[]): Promise<number> {
        return await this.client.srem(key, ...members);
    }

    async smembers(key: string, toObject: false): Promise<string[]>;
    async smembers<T>(key: string, toObject: true): Promise<T[]>;
    async smembers<T>(key: string, toObject: boolean): Promise<unknown> {
        const result = await this.client.smembers(key);
        if (!toObject) return result;
        return result.map(val => {
            try {
                return JSON.parse(val) as T;
            } catch {
                return val;
            }
        });
    }

    async expire(key: string, ttl: number): Promise<boolean> {
        return !!(await this.client.expire(key, ttl));
    }

    async ttl(key: string): Promise<number> {
        return this.client.ttl(key);
    }

    async exists(...keys: string[]): Promise<number> {
        return this.client.exists(...keys);
    }

    async incr(key: string): Promise<number> {
        return this.client.incr(key);
    }

    async keys(pattern: string): Promise<string[]> {
        return this.client.keys(pattern);
    }

    multi() {
        return this.client.multi();
    }
}
