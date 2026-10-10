import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerTemplateRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/templates",
        summary: "List templates",
        tags: ["Templates"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Templates list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/templates",
        summary: "Create a template",
        tags: ["Templates"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Template created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "put",
        path: "/api/templates/{id}",
        summary: "Update a template",
        tags: ["Templates"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Template updated", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/templates/{id}",
        summary: "Delete a template",
        tags: ["Templates"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Template deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/templates/apply",
        summary: "Apply templates in bulk",
        tags: ["Templates"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            200: { description: "Templates applied", content: { "application/json": { schema: z.any() } } },
        },
    });
}
