import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerMessageTemplateRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/message-templates",
        summary: "List message templates",
        tags: ["Message Templates"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Message templates list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/message-templates/{id}",
        summary: "Get message template by ID",
        tags: ["Message Templates"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Message template details", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/message-templates",
        summary: "Create a message template",
        tags: ["Message Templates"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Message template created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "put",
        path: "/api/message-templates/{id}",
        summary: "Update a message template",
        tags: ["Message Templates"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Message template updated", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/message-templates/{id}",
        summary: "Delete a message template",
        tags: ["Message Templates"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: {
                description: "Message template deleted",
                content: { "application/json": { schema: SuccessMessage } },
            },
        },
    });
}
