import { resolveDeleteStatus } from "./audit.subscriber";

describe("resolveDeleteStatus", () => {
    it("retorna Sucesso quando o CPE também foi removido do GenieACS", () => {
        expect(resolveDeleteStatus(true)).toBe("Sucesso");
    });

    it("retorna Parcial quando o CPE permanece no GenieACS", () => {
        expect(resolveDeleteStatus(false)).toBe("Parcial");
    });
});
