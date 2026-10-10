import { WebhookController } from "./webhook.controller";
import { webhookRoutes } from "./webhook.routes";

export { WebhookController, webhookRoutes };

export function registerWebhookModule(): void {
    // sem dependencias DI proprias
}
