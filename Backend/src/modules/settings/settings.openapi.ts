import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";

export function registerSettingsRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/settings",
        summary: "Get settings",
        tags: ["Settings"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Settings object", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/settings",
        summary: "Create settings entry",
        tags: ["Settings"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Settings created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "put",
        path: "/api/settings",
        summary: "Update settings",
        tags: ["Settings"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            200: { description: "Settings updated", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/settings",
        summary: "Delete settings",
        tags: ["Settings"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Settings deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });
}
