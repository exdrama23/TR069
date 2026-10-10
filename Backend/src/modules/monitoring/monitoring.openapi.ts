import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";

export function registerMonitoringRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/monitoring/history/{serialNumber}",
        summary: "Get monitoring history for a device",
        tags: ["Monitoring"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ serialNumber: z.string() }) },
        responses: {
            200: { description: "Metrics history", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/monitoring/alerts/active",
        summary: "List active alerts",
        tags: ["Monitoring"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Active alerts list", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/monitoring/summary",
        summary: "Get monitoring summary",
        tags: ["Monitoring"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Summary statistics", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/monitoring/integrations",
        summary: "Check integration health",
        tags: ["Monitoring"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "Integration statuses", content: { "application/json": { schema: z.any() } } },
        },
    });
}
