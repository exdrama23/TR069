import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerFileRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/files",
        summary: "List uploaded files",
        tags: ["Files"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Files list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/files",
        summary: "Upload a file",
        tags: ["Files"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "multipart/form-data": { schema: z.any() } } } },
        responses: {
            201: { description: "File uploaded", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/files/{id}",
        summary: "Delete a file",
        tags: ["Files"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "File deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });
}
