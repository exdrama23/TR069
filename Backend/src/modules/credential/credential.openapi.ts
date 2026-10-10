import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerCredentialRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/credentials",
        summary: "List credentials",
        tags: ["Credentials"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Credentials list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/credentials",
        summary: "Create a credential",
        tags: ["Credentials"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Credential created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/credentials/{id}",
        summary: "Get credential by ID",
        tags: ["Credentials"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Credential details", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "put",
        path: "/api/credentials/{id}",
        summary: "Update a credential",
        tags: ["Credentials"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Credential updated", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/credentials/{id}",
        summary: "Delete a credential",
        tags: ["Credentials"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Credential deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });
}
