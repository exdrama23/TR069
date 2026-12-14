import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { PRE_CREATE_MAX_ATTEMPTS, PreCreateUsuarioProvider, type PreCreateData } from "./pre-create-usuario.provider";
import type { RedisService } from "../../../infra/redis/redis.service";

const sampleData: PreCreateData = {
    usuario: {
        name: "Operador Teste",
        email: "op@isp.com",
        password: "$argon2id$hash",
    },
    confirmTokenHash: "token-hash",
    codigoHash: "codigo-hash",
};

describe("PreCreateUsuarioProvider", () => {
    it("exporta PRE_CREATE_MAX_ATTEMPTS igual a 5", () => {
        expect(PRE_CREATE_MAX_ATTEMPTS).toBe(5);
    });

    it("impede sobrescrita simultânea quando o lock NX falha e não remove o lock ativo", async () => {
        const setNx = jest.fn<RedisService["setNx"]>().mockResolvedValueOnce(true).mockResolvedValueOnce(false);
        const set = jest.fn<RedisService["set"]>().mockResolvedValue("OK");
        const del = jest.fn<RedisService["del"]>().mockResolvedValue(1);

        const provider = new PreCreateUsuarioProvider({ setNx, set, del } as unknown as RedisService);

        const first = await provider.save(sampleData);
        const second = await provider.save(sampleData);

        expect(first).toBe(true);
        expect(second).toBe(false);
        expect(setNx).toHaveBeenCalledTimes(2);
        expect(set).toHaveBeenCalledTimes(2);
        expect(del).toHaveBeenCalledTimes(1);
        expect(del).toHaveBeenCalledWith("pre-create:op@isp.com:lock");
    });
});
