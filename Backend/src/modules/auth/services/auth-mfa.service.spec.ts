import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { AuthMfaService } from "./auth-mfa.service";
import type { MfaProvider } from "../providers/mfa.provider";
import type { SessionProvider } from "../providers/session.provider";

function makeService(): AuthMfaService {
    return new AuthMfaService({} as unknown as MfaProvider, {} as unknown as SessionProvider);
}

describe("AuthMfaService", () => {
    it("should generate 8-digit numeric code", () => {
        const { code } = makeService().generateMfaCode();

        expect(code).toMatch(/^\d{8}$/);
    });

    it("should generate MFA token with MFA- prefix", () => {
        const { mfaToken, mfaTokenHash, codeHash } = makeService().generateMfaCode();

        expect(mfaToken.startsWith("MFA-")).toBe(true);
        expect(mfaTokenHash).toBeDefined();
        expect(codeHash).toBeDefined();
    });

    it("should generate unique codes", () => {
        const service = makeService();

        expect(service.generateMfaCode().mfaToken).not.toBe(service.generateMfaCode().mfaToken);
    });
});
