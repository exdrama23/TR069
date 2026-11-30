import { timingSafeEqual } from "crypto";
import { env } from "../../config/env.config";

/**
 * Valida o segredo compartilhado de webhooks.
 *
 * Falha fechada: se o segredo não estiver configurado no ambiente, nenhuma
 * requisição é aceita. A comparação é feita em tempo constante para não vazar
 * informação pelo tempo de resposta.
 */
export function isValidWebhookSecret(provided: string | string[] | undefined): boolean {
    const expected = env.IXC_WEBHOOK_SECRET;
    if (!expected || typeof provided !== "string" || provided.length === 0) {
        return false;
    }

    const providedBuffer = Buffer.from(provided);
    const expectedBuffer = Buffer.from(expected);

    return (
        providedBuffer.length === expectedBuffer.length &&
        timingSafeEqual(providedBuffer, expectedBuffer)
    );
}
