import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { isValidWebhookSecret } from "./webhookSecret";

describe("isValidWebhookSecret", () => {
    it("aceita o segredo configurado no ambiente", () => {
        expect(isValidWebhookSecret(process.env.IXC_WEBHOOK_SECRET)).toBe(true);
    });

    it("recusa segredo incorreto de mesmo tamanho", () => {
        const expected = process.env.IXC_WEBHOOK_SECRET as string;
        const wrong = expected.slice(0, -1) + (expected.endsWith("a") ? "b" : "a");

        expect(isValidWebhookSecret(wrong)).toBe(false);
    });

    it("recusa segredo de tamanho diferente", () => {
        expect(isValidWebhookSecret("curto")).toBe(false);
    });

    it("falha fechado sem segredo no header", () => {
        expect(isValidWebhookSecret(undefined)).toBe(false);
        expect(isValidWebhookSecret("")).toBe(false);
        expect(isValidWebhookSecret([])).toBe(false);
    });
});
