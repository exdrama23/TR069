import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import EventCorrelation, { resetRegionalCooldowns } from "./event-correlation.service";

describe("EventCorrelation", () => {
    beforeEach(() => {
        resetRegionalCooldowns();
        jest.restoreAllMocks();
    });

    it("filtra consulta SQL por região e dispara alerta apenas uma vez dentro do cooldown", async () => {
        const query = jest.fn<(sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>>();
        query.mockResolvedValue({ rows: [{ offline_count: "4" }] });

        const cooldownState = new Set<string>();
        const acquireCooldown = jest.fn<(region: string, ttlSeconds: number) => Promise<boolean>>(async region => {
            if (cooldownState.has(region)) return false;
            cooldownState.add(region);
            return true;
        });
        const sendRegionalAlert = jest.fn<(region: string, count: number) => Promise<void>>().mockResolvedValue(undefined);

        const first = await EventCorrelation.checkRegionalOutage("Zona Sul", {
            query,
            acquireCooldown,
            sendRegionalAlert,
        });
        const second = await EventCorrelation.checkRegionalOutage("Zona Sul", {
            query,
            acquireCooldown,
            sendRegionalAlert,
        });

        expect(first).toBe(true);
        expect(second).toBe(false);
        expect(query).toHaveBeenCalledWith(expect.stringContaining("AND region = $1"), ["Zona Sul"]);
        expect(sendRegionalAlert).toHaveBeenCalledTimes(1);
        expect(sendRegionalAlert).toHaveBeenCalledWith("Zona Sul", 4);
    });

    it("permite disparos independentes para regiões diferentes", async () => {
        const query = jest
            .fn<(sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>>()
            .mockResolvedValue({ rows: [{ offline_count: "3" }] });

        const cooldownState = new Set<string>();
        const acquireCooldown = jest.fn<(region: string, ttlSeconds: number) => Promise<boolean>>(async region => {
            if (cooldownState.has(region)) return false;
            cooldownState.add(region);
            return true;
        });
        const sendRegionalAlert = jest.fn<(region: string, count: number) => Promise<void>>().mockResolvedValue(undefined);

        const norte = await EventCorrelation.checkRegionalOutage("Norte", {
            query,
            acquireCooldown,
            sendRegionalAlert,
        });
        const sul = await EventCorrelation.checkRegionalOutage("Sul", {
            query,
            acquireCooldown,
            sendRegionalAlert,
        });

        expect(norte).toBe(true);
        expect(sul).toBe(true);
        expect(sendRegionalAlert).toHaveBeenCalledTimes(2);
    });

    it("não dispara alerta quando contagem offline da região é menor que 2", async () => {
        const query = jest
            .fn<(sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>>()
            .mockResolvedValue({ rows: [{ offline_count: "1" }] });
        const acquireCooldown = jest.fn<(region: string, ttlSeconds: number) => Promise<boolean>>();
        const sendRegionalAlert = jest.fn<(region: string, count: number) => Promise<void>>();

        const triggered = await EventCorrelation.checkRegionalOutage("Centro", {
            query,
            acquireCooldown,
            sendRegionalAlert,
        });

        expect(triggered).toBe(false);
        expect(acquireCooldown).not.toHaveBeenCalled();
        expect(sendRegionalAlert).not.toHaveBeenCalled();
    });
});
