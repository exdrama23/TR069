import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { ErrorResponse, SuccessMessage } from "../../core/config/openapi/components";
import {
    getCpesSchema,
    getCpeParamsSchema,
    pingBodySchema,
    tracerouteBodySchema,
    getDiagnosticParamsSchema,
    createCpeSchema,
    updateCpeSchema,
    scheduleTaskBodySchema,
} from "./dto/cpe.schema";

const QueuedJobResponse = z.object({
    success: z.literal(true),
    data: z.object({
        jobId: z.string(),
        status: z.string().optional(),
        state: z.string().optional(),
        message: z.string().optional(),
    }),
    message: z.string(),
});

export function registerCpeRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/cpes",
        summary: "List all CPEs (devices)",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { query: getCpesSchema },
        responses: {
            200: { description: "List of CPEs with metrics", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes",
        summary: "Register a new CPE",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: {
            body: { content: { "application/json": { schema: createCpeSchema } } },
        },
        responses: {
            201: {
                description: "Device registered",
                content: { "application/json": { schema: z.object({ message: z.string(), device: z.unknown() }) } },
            },
            400: { description: "Validation error", content: { "application/json": { schema: ErrorResponse } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}",
        summary: "Get CPE by ID",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "CPE details with metrics", content: { "application/json": { schema: z.unknown() } } },
            404: { description: "Not found", content: { "application/json": { schema: ErrorResponse } } },
        },
    });

    registry.registerPath({
        method: "put",
        path: "/api/cpes/{id}",
        summary: "Update CPE metadata",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: {
            params: getCpeParamsSchema,
            body: {
                content: {
                    "application/json": {
                        schema: updateCpeSchema,
                    },
                },
            },
        },
        responses: {
            200: { description: "Updated device", content: { "application/json": { schema: z.unknown() } } },
            400: { description: "Validation error", content: { "application/json": { schema: ErrorResponse } } },
        },
    });

    registry.registerPath({
        method: "delete",
        path: "/api/cpes/{id}",
        summary: "Delete a CPE",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Device deleted", content: { "application/json": { schema: SuccessMessage } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/{id}/reboot",
        summary: "Reboot a CPE device",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            202: { description: "Reboot command queued", content: { "application/json": { schema: QueuedJobResponse } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/{id}/sync",
        summary: "Sync CPE (refreshObject)",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            202: { description: "Sync command queued", content: { "application/json": { schema: QueuedJobResponse } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/health",
        summary: "Get CPE health status",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Health metrics", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/connected-devices",
        summary: "List devices connected to the CPE",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Connected hosts list", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/ports",
        summary: "Get CPE port status and stats",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Ports information", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/logs",
        summary: "Get CPE event logs",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Device logs", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/location",
        summary: "Get CPE geographic location",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Location data", content: { "application/json": { schema: z.unknown() } } },
            404: { description: "Location not registered", content: { "application/json": { schema: ErrorResponse } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/discovery",
        summary: "Get network discovery data",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Discovery data", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/{id}/diagnostics/ping",
        summary: "Run ping diagnostic",
        tags: ["CPE Diagnostics"],
        security: [{ bearerAuth: [] }],
        request: {
            params: getCpeParamsSchema,
            body: { content: { "application/json": { schema: pingBodySchema } } },
        },
        responses: {
            202: { description: "Ping diagnostic queued", content: { "application/json": { schema: QueuedJobResponse } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/{id}/diagnostics/traceroute",
        summary: "Run traceroute diagnostic",
        tags: ["CPE Diagnostics"],
        security: [{ bearerAuth: [] }],
        request: {
            params: getCpeParamsSchema,
            body: { content: { "application/json": { schema: tracerouteBodySchema } } },
        },
        responses: {
            202: { description: "Traceroute queued", content: { "application/json": { schema: QueuedJobResponse } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/diagnostics/{type}",
        summary: "Get diagnostic results",
        tags: ["CPE Diagnostics"],
        security: [{ bearerAuth: [] }],
        request: { params: getDiagnosticParamsSchema },
        responses: {
            200: { description: "Diagnostic results", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/rpc-parameters",
        summary: "List writable TR-069 parameters",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "RPC parameters", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/custom-rpc",
        summary: "Execute custom TR-069 RPC",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: {
            body: {
                content: {
                    "application/json": {
                        schema: z.object({ deviceId: z.string(), rpc: z.string(), params: z.unknown().optional() }),
                    },
                },
            },
        },
        responses: {
            200: { description: "RPC result", content: { "application/json": { schema: z.unknown() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/schedule",
        summary: "Schedule a device task",
        tags: ["CPE"],
        security: [{ bearerAuth: [] }],
        request: {
            body: {
                content: { "application/json": { schema: scheduleTaskBodySchema } },
            },
        },
        responses: {
            202: { description: "Task scheduled", content: { "application/json": { schema: QueuedJobResponse } } },
        },
    });
}
