import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { AuthRegistrationService } from "./auth-registration.service";
import type { PreCreateUsuarioProvider } from "../providers/pre-create-usuario.provider";

function makeService(): AuthRegistrationService {
    return new AuthRegistrationService({} as unknown as PreCreateUsuarioProvider);
}

describe("AuthRegistrationService", () => {
    it("should generate 8-digit numeric code", () => {
        const { codigo } = makeService().generateConfirmCode();

        expect(codigo).toMatch(/^\d{8}$/);
    });

    it("should generate confirm token with CT- prefix", () => {
        const { confirmToken, confirmTokenHash, codigoHash } = makeService().generateConfirmCode();

        expect(confirmToken.startsWith("CT-")).toBe(true);
        expect(confirmTokenHash).toBeDefined();
        expect(codigoHash).toBeDefined();
    });

    it("should generate unique tokens", () => {
        const service = makeService();

        expect(service.generateConfirmCode().confirmToken).not.toBe(service.generateConfirmCode().confirmToken);
    });
});
