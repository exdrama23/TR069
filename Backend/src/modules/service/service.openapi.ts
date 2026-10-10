import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerServiceRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/services/definitions",
        summary: "List service definitions",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Service definitions list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/services/definitions/{id}",
        summary: "Get service definition",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Service definition details", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/services/definitions",
        summary: "Create service definition",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Service definition created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "put",
        path: "/api/services/definitions/{id}",
        summary: "Update service definition",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Service definition updated", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/services/definitions/{id}",
        summary: "Delete service definition",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: {
                description: "Service definition deleted",
                content: { "application/json": { schema: SuccessMessage } },
            },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/services/instances",
        summary: "List service instances",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Service instances list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/services/instances/{id}",
        summary: "Get service instance",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Service instance details", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/services/instances",
        summary: "Create service instance",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Service instance created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/services/instances/{id}/retry",
        summary: "Retry service instance",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Retry initiated", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/services/validate-script",
        summary: "Validate a script",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            200: { description: "Validation result", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/services/test-script",
        summary: "Test a script against a device",
        tags: ["Services"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            200: { description: "Test result", content: { "application/json": { schema: z.any() } } },
        },
    });
}
