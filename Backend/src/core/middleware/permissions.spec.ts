import { describe, expect, it } from "@jest/globals";
import { hasEveryPermission, hasPermission, PERMISSIONS } from "./permissions";

describe("hasPermission", () => {
    it("denies when the user has no permissions", () => {
        expect(hasPermission([], PERMISSIONS.CPE_VIEW)).toBe(false);
        expect(hasPermission(undefined, PERMISSIONS.CPE_VIEW)).toBe(false);
    });

    it("grants an exact permission", () => {
        expect(hasPermission([PERMISSIONS.CPE_VIEW], PERMISSIONS.CPE_VIEW)).toBe(true);
    });

    it("does not grant a different action of the same resource", () => {
        expect(hasPermission([PERMISSIONS.CPE_VIEW], PERMISSIONS.CPE_EXECUTE)).toBe(false);
    });

    it("grants everything with the wildcard", () => {
        expect(hasPermission([PERMISSIONS.ALL], PERMISSIONS.SETTINGS_MANAGE)).toBe(true);
        expect(hasPermission([PERMISSIONS.ALL], "qualquer:coisa")).toBe(true);
    });

    it("grants a whole resource with resource wildcard", () => {
        expect(hasPermission(["cpe:*"], PERMISSIONS.CPE_EXECUTE)).toBe(true);
        expect(hasPermission(["cpe:*"], PERMISSIONS.CPE_MANAGE)).toBe(true);
        expect(hasPermission(["cpe:*"], PERMISSIONS.WIFI_VIEW)).toBe(false);
    });

    it("ignores empty strings", () => {
        expect(hasPermission([""], PERMISSIONS.CPE_VIEW)).toBe(false);
    });
});

describe("hasEveryPermission", () => {
    it("requires all permissions", () => {
        expect(
            hasEveryPermission([PERMISSIONS.CPE_VIEW], [PERMISSIONS.CPE_VIEW, PERMISSIONS.CPE_MANAGE]),
        ).toBe(false);
        expect(
            hasEveryPermission(
                [PERMISSIONS.CPE_VIEW, PERMISSIONS.CPE_MANAGE],
                [PERMISSIONS.CPE_VIEW, PERMISSIONS.CPE_MANAGE],
            ),
        ).toBe(true);
    });

    it("passes when nothing is required", () => {
        expect(hasEveryPermission([], [])).toBe(true);
    });
});
