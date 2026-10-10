import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerUserRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/users",
        summary: "List users",
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Users list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/users",
        summary: "Create a user",
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "User created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "put",
        path: "/api/users/{id}",
        summary: "Update a user",
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "User updated", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/users/{id}",
        summary: "Delete a user",
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "User deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/users/levels",
        summary: "List access levels",
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Access levels list", content: { "application/json": { schema: z.any() } } },
        },
    });
}
