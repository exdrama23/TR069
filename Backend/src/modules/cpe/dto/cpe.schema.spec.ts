import { describe, expect, it } from "@jest/globals";
import {
    pingBodySchema,
    scheduleTaskBodySchema,
    tracerouteBodySchema,
    updateCpeSchema,
} from "./cpe.schema";

describe("CPE body schemas", () => {
    describe("updateCpeSchema", () => {
        it("should accept allowed fields", () => {
            const parsed = updateCpeSchema.safeParse({
                modelName: "HG8245Q2",
                pppoeUser: "cliente01",
                latitude: -23.55,
                longitude: -46.63,
                address: "Rua A, 100",
                city: "Sao Paulo",
                state: "SP",
            });

            expect(parsed.success).toBe(true);
        });

        it("should reject unknown or protected fields", () => {
            const parsed = updateCpeSchema.safeParse({
                status: "Online",
            });

            expect(parsed.success).toBe(false);
        });

        it("should reject empty payload", () => {
            const parsed = updateCpeSchema.safeParse({});

            expect(parsed.success).toBe(false);
        });
    });

    describe("pingBodySchema", () => {
        it("should accept valid host and apply defaults", () => {
            const parsed = pingBodySchema.safeParse({ host: "8.8.8.8" });

            expect(parsed.success).toBe(true);
            if (parsed.success) {
                expect(parsed.data.count).toBe(4);
                expect(parsed.data.timeout).toBe(1000);
                expect(parsed.data.dataBlockSize).toBe(64);
            }
        });

        it("should reject host with invalid characters", () => {
            const parsed = pingBodySchema.safeParse({ host: "8.8.8.8;id" });

            expect(parsed.success).toBe(false);
        });
    });

    describe("tracerouteBodySchema", () => {
        it("should accept valid host and apply defaults", () => {
            const parsed = tracerouteBodySchema.safeParse({ host: "google.com" });

            expect(parsed.success).toBe(true);
            if (parsed.success) {
                expect(parsed.data.maxHops).toBe(30);
                expect(parsed.data.timeout).toBe(5000);
            }
        });

        it("should reject invalid host", () => {
            const parsed = tracerouteBodySchema.safeParse({ host: "bad host" });

            expect(parsed.success).toBe(false);
        });
    });

    describe("scheduleTaskBodySchema", () => {
        it("should accept future ISO timestamp", () => {
            const future = new Date(Date.now() + 60_000).toISOString();
            const parsed = scheduleTaskBodySchema.safeParse({
                deviceId: "dev-1",
                action: "reboot",
                time: future,
            });

            expect(parsed.success).toBe(true);
        });

        it("should reject past ISO timestamp", () => {
            const past = new Date(Date.now() - 60_000).toISOString();
            const parsed = scheduleTaskBodySchema.safeParse({
                deviceId: "dev-1",
                action: "reboot",
                time: past,
            });

            expect(parsed.success).toBe(false);
        });
    });
});
