import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { RedisService } from "./redis.service";

describe("RedisService.setNx", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("executa SET com EX e NX retornando true quando adquire e false quando já existe", async () => {
        const setMock = jest
            .fn<(k: string, v: string, ex: string, ttl: number, nx: string) => Promise<"OK" | null>>()
            .mockResolvedValueOnce("OK")
            .mockResolvedValueOnce(null);

        const service = new RedisService();
        Object.defineProperty(service, "client", {
            get: () => ({ set: setMock }),
            configurable: true,
        });

        const first = await service.setNx("lock:email", "1", 10);
        const second = await service.setNx("lock:email", "1", 10);

        expect(setMock).toHaveBeenNthCalledWith(1, "lock:email", "1", "EX", 10, "NX");
        expect(setMock).toHaveBeenNthCalledWith(2, "lock:email", "1", "EX", 10, "NX");
        expect(first).toBe(true);
        expect(second).toBe(false);
    });
});
