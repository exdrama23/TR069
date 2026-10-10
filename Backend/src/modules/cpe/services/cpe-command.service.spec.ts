import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { CpeCommandService } from "./cpe-command.service";
import type { CpeRepository } from "../cpe.repository";
import type { CpeGenieAdapter } from "../adapters/cpe-genie.adapter";
import type { CpeCache } from "../../../infra/cache/cpe-cache";
import { ValidationError } from "../../../core/utils/errorClasses";

function makeService(): CpeCommandService {
    return new CpeCommandService(
        {} as unknown as CpeRepository,
        {} as unknown as CpeGenieAdapter,
        {} as unknown as CpeCache,
    );
}

describe("CpeCommandService", () => {
    it("should reject create without serialNumber", async () => {
        const service = makeService();

        await expect(service.create({ serialNumber: "", modelName: "AX1800", userEmail: "admin@isp" })).rejects.toThrow(
            ValidationError,
        );
    });

    it("should reject create without modelName", async () => {
        const service = makeService();

        await expect(service.create({ serialNumber: "SN123", modelName: "", userEmail: "admin@isp" })).rejects.toThrow(
            "serialNumber e modelName são obrigatórios",
        );
    });
});
