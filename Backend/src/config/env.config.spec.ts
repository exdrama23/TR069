import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "@jest/globals";
import { parseEnv } from "./env.config";
import { resolveTimescaleUrl } from "../infra/database/pg";

const baseValidEnv: Record<string, string> = {
    MONGODB_URI: "mongodb://localhost:27017/tr069",
    GENIEACS_URL: "http://127.0.0.1:7557",
    IXC_URL: "http://localhost:3002",
    IXC_TOKEN: "token-teste",
    IXC_WEBHOOK_SECRET: "secret-teste",
    JWT_SECRET: "a".repeat(32),
    SHA256_KEY: "b".repeat(32),
    COOKIES_KEY: "c".repeat(32),
};

describe("env.config e TimescaleDB", () => {
    it("usa PG_PORT padrão 5432 quando não informada", () => {
        const result = parseEnv(baseValidEnv);

        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.PG_PORT).toBe(5432);
            expect(resolveTimescaleUrl(result.data)).toBe(
                "postgresql://postgres:postgres@localhost:5432/tr069_metrics",
            );
        }
    });

    it("aceita PG_PORT válida informada no ambiente", () => {
        const result = parseEnv({ ...baseValidEnv, PG_PORT: "5435" });

        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.PG_PORT).toBe(5435);
            expect(resolveTimescaleUrl(result.data)).toBe(
                "postgresql://postgres:postgres@localhost:5435/tr069_metrics",
            );
        }
    });

    it("rejeita PG_PORT inválida", () => {
        const invalidZero = parseEnv({ ...baseValidEnv, PG_PORT: "0" });
        const invalidRange = parseEnv({ ...baseValidEnv, PG_PORT: "70000" });
        const invalidText = parseEnv({ ...baseValidEnv, PG_PORT: "abc" });

        expect(invalidZero.success).toBe(false);
        expect(invalidRange.success).toBe(false);
        expect(invalidText.success).toBe(false);
    });

    it("prioriza TIMESCALE_URL quando definida e valida formato de URL", () => {
        const valid = parseEnv({
            ...baseValidEnv,
            TIMESCALE_URL: "postgresql://user:pass@timescale.internal:5432/metrics",
        });
        expect(valid.success).toBe(true);
        if (valid.success) {
            expect(resolveTimescaleUrl(valid.data)).toBe("postgresql://user:pass@timescale.internal:5432/metrics");
        }

        const invalid = parseEnv({
            ...baseValidEnv,
            TIMESCALE_URL: "nao-e-url",
        });
        expect(invalid.success).toBe(false);
    });

    it("configura Redis nos docker-compose de teste e produção com maxmemory-policy noeviction", () => {
        const testComposePath = path.resolve(process.cwd(), "..", "tests", "docker-compose.test.yml");
        const prodComposePath = path.resolve(process.cwd(), "..", "docker-compose.prod.yml");

        const testContent = fs.readFileSync(testComposePath, "utf8");
        const prodContent = fs.readFileSync(prodComposePath, "utf8");

        expect(testContent).toContain("--maxmemory-policy");
        expect(testContent).toContain("noeviction");
        expect(prodContent).toContain("--maxmemory-policy");
        expect(prodContent).toContain("noeviction");
    });
});
