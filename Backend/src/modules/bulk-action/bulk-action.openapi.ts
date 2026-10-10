import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerBulkActionRoutes() {
    registry.registerPath({
        method: "post",
        path: "/api/bulk-actions",
        summary: "Create a bulk action",
        tags: ["Bulk Actions"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: z.any() } } } },
        responses: {
            201: { description: "Bulk action created", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/bulk-actions",
        summary: "List bulk actions",
        tags: ["Bulk Actions"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Bulk actions list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/bulk-actions/{id}",
        summary: "Delete a bulk action",
        tags: ["Bulk Actions"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId }) },
        responses: {
            200: { description: "Bulk action deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });
}
