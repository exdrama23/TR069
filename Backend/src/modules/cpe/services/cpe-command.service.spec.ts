import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import mongoose from "mongoose";
import { CpeCommandService } from "./cpe-command.service";
import type { CpeRepository } from "../cpe.repository";
import type { CpeGenieAdapter } from "../adapters/cpe-genie.adapter";
import type { CpeCache } from "../../../infra/cache/cpe-cache";
import { ValidationError } from "../../../core/utils/errorClasses";

function makeService(deps?: {
    repo?: Partial<CpeRepository>;
    adapter?: Partial<CpeGenieAdapter>;
    cache?: Partial<CpeCache>;
}): CpeCommandService {
    return new CpeCommandService(
        (deps?.repo ?? {}) as unknown as CpeRepository,
        (deps?.adapter ?? {}) as unknown as CpeGenieAdapter,
        (deps?.cache ?? {}) as unknown as CpeCache,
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

    it("should omit _id from filter when deleting by serialNumber", async () => {
        const findOne = jest.fn<CpeRepository["findOne"]>().mockResolvedValue(null);
        const deleteOne = jest.fn<CpeRepository["deleteOne"]>().mockResolvedValue(null);
        const invalidateListCache = jest.fn<CpeCache["invalidateListCache"]>().mockResolvedValue(undefined);
        const invalidateById = jest.fn<CpeCache["invalidateById"]>().mockResolvedValue(undefined);

        const service = makeService({
            repo: { findOne, deleteOne },
            cache: { invalidateListCache, invalidateById },
        });

        await service.delete("ZTEGC1234567", "admin@isp");

        const expectedFilter = {
            $or: [{ serialNumber: "ZTEGC1234567" }, { genieAcsId: "ZTEGC1234567" }],
        };
        expect(findOne).toHaveBeenCalledWith(expectedFilter);
        expect(deleteOne).toHaveBeenCalledWith(expectedFilter);
    });

    it("should include _id in filter when deleting by valid ObjectId", async () => {
        const objectId = new mongoose.Types.ObjectId().toString();
        const findOne = jest.fn<CpeRepository["findOne"]>().mockResolvedValue(null);
        const deleteOne = jest.fn<CpeRepository["deleteOne"]>().mockResolvedValue(null);
        const invalidateListCache = jest.fn<CpeCache["invalidateListCache"]>().mockResolvedValue(undefined);
        const invalidateById = jest.fn<CpeCache["invalidateById"]>().mockResolvedValue(undefined);

        const service = makeService({
            repo: { findOne, deleteOne },
            cache: { invalidateListCache, invalidateById },
        });

        await service.delete(objectId, "admin@isp");

        const expectedFilter = {
            $or: [{ _id: objectId }, { serialNumber: objectId }, { genieAcsId: objectId }],
        };
        expect(findOne).toHaveBeenCalledWith(expectedFilter);
        expect(deleteOne).toHaveBeenCalledWith(expectedFilter);
    });
});
