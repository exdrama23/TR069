import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";

export function registerWebhookRoutes() {
    registry.registerPath({
        method: "post",
        path: "/api/webhooks/ixc",
        summary: "Receive IXC Soft webhook",
        tags: ["Webhooks"],
        responses: {
            200: { description: "Webhook processed", content: { "application/json": { schema: SuccessMessage } } },
        },
    });
}
