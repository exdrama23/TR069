import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerProfileRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/profiles",
        summary: "List profiles",
        tags: ["Profiles"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Profiles list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/profiles",
        summary: "Create a profile",
        tags: ["Profiles"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Profile created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/profiles/{id}",
        summary: "Delete a profile",
        tags: ["Profiles"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Profile deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });
}
