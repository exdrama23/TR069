import { describe, expect, it } from "@jest/globals";
import { resolveSeedConfig, SeedConfigError } from "./seed.config";

const validEnv = {
    NODE_ENV: "development",
    MONGODB_URI: "mongodb://localhost:27017/tr069_test",
    SEED_ADMIN_EMAIL: "admin@local.test",
    SEED_ADMIN_PASSWORD: "senha-forte-2026",
} as const;

describe("resolveSeedConfig", () => {
    it("aceita configuração válida em desenvolvimento", () => {
        const config = resolveSeedConfig({ ...validEnv });

        expect(config).toEqual({
            nodeEnv: "development",
            mongodbUri: "mongodb://localhost:27017/tr069_test",
            adminEmail: "admin@local.test",
            adminPassword: "senha-forte-2026",
            adminName: "Administrador Sistema",
        });
    });

    it("normaliza e-mail e nome", () => {
        const config = resolveSeedConfig({
            ...validEnv,
            SEED_ADMIN_EMAIL: "  Admin@Local.Test ",
            SEED_ADMIN_NAME: "  Operação  ",
        });

        expect(config.adminEmail).toBe("admin@local.test");
        expect(config.adminName).toBe("Operação");
    });

    it("bloqueia produção sem autorização explícita", () => {
        expect(() => resolveSeedConfig({ ...validEnv, NODE_ENV: "production" })).toThrow(SeedConfigError);
        expect(() => resolveSeedConfig({ ...validEnv, NODE_ENV: "production" })).toThrow(/produção/);
    });

    it("só aceita ALLOW_SEED_IN_PRODUCTION=true literal", () => {
        expect(() =>
            resolveSeedConfig({ ...validEnv, NODE_ENV: "production", ALLOW_SEED_IN_PRODUCTION: "1" }),
        ).toThrow(SeedConfigError);
        expect(() =>
            resolveSeedConfig({ ...validEnv, NODE_ENV: "production", ALLOW_SEED_IN_PRODUCTION: "TRUE" }),
        ).toThrow(SeedConfigError);
    });

    it("permite produção com ALLOW_SEED_IN_PRODUCTION=true", () => {
        const config = resolveSeedConfig({
            ...validEnv,
            NODE_ENV: "production",
            ALLOW_SEED_IN_PRODUCTION: "true",
        });

        expect(config.nodeEnv).toBe("production");
    });

    it("rejeita credenciais ausentes", () => {
        expect(() => resolveSeedConfig({ ...validEnv, SEED_ADMIN_EMAIL: undefined })).toThrow(SeedConfigError);
        expect(() => resolveSeedConfig({ ...validEnv, SEED_ADMIN_PASSWORD: undefined })).toThrow(SeedConfigError);
        expect(() => resolveSeedConfig({ ...validEnv, MONGODB_URI: undefined })).toThrow(SeedConfigError);
    });

    it("rejeita e-mail inválido", () => {
        expect(() => resolveSeedConfig({ ...validEnv, SEED_ADMIN_EMAIL: "nao-e-email" })).toThrow(/SEED_ADMIN_EMAIL/);
    });

    it("rejeita senha curta", () => {
        expect(() => resolveSeedConfig({ ...validEnv, SEED_ADMIN_PASSWORD: "curta123" })).toThrow(/12 caracteres/);
    });

    it("rejeita senha conhecida mesmo com tamanho suficiente", () => {
        expect(() =>
            resolveSeedConfig({ ...validEnv, SEED_ADMIN_PASSWORD: "admin_password_2026" }),
        ).toThrow(/senha conhecida/);
        expect(() => resolveSeedConfig({ ...validEnv, SEED_ADMIN_PASSWORD: "Mudar1234567890" })).not.toThrow();
        expect(() => resolveSeedConfig({ ...validEnv, SEED_ADMIN_PASSWORD: "mudar123" })).toThrow(/senha conhecida|12 caracteres/);
    });

    it("rejeita URI de Mongo com esquema errado", () => {
        expect(() => resolveSeedConfig({ ...validEnv, MONGODB_URI: "http://localhost:27017" })).toThrow(
            /mongodb:\/\//,
        );
    });
});
