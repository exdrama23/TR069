import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { paginationSchema } from "../../shared/schemas/shared/pagination.schema";

export function registerAuditRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/audit",
        summary: "List audit logs",
        tags: ["Audit"],
        security: [{ bearerAuth: [] }],
        request: { query: paginationSchema },
        responses: {
            200: { description: "Paginated audit logs", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/audit/device/{deviceId}",
        summary: "Get audit logs by device",
        tags: ["Audit"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ deviceId: z.string() }) },
        responses: {
            200: { description: "Device audit logs", content: { "application/json": { schema: z.any() } } },
        },
    });
}
