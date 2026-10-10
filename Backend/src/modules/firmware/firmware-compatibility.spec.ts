import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { FirmwareService } from "./firmware.service";

describe("FirmwareService.isCompatible", () => {
    it("should accept matching vendor and product", () => {
        expect(
            FirmwareService.isCompatible(
                { vendor: "FiberHome", productClass: "F670L" },
                { vendor: "FiberHome", productClass: "F670L" },
            ),
        ).toBe(true);
    });

    it("should accept vendor case-insensitively", () => {
        expect(
            FirmwareService.isCompatible(
                { vendor: "fiberhome", productClass: "F670L" },
                { vendor: "FiberHome AN5506", productClass: "F670L" },
            ),
        ).toBe(true);
    });

    it("should reject vendor mismatch", () => {
        expect(
            FirmwareService.isCompatible(
                { vendor: "FiberHome", productClass: "F670L" },
                { vendor: "Huawei", productClass: "F670L" },
            ),
        ).toBe(false);
    });

    it("should reject product mismatch", () => {
        expect(
            FirmwareService.isCompatible(
                { vendor: "FiberHome", productClass: "F670L" },
                { vendor: "FiberHome", productClass: "HG6245D" },
            ),
        ).toBe(false);
    });

    it("should reject missing device vendor", () => {
        expect(FirmwareService.isCompatible({ vendor: "FiberHome", productClass: "F670L" }, {})).toBe(false);
    });
});
