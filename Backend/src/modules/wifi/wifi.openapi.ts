import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { SuccessMessage } from "../../core/config/openapi/components";
import { getCpeParamsSchema } from "../cpe/dto/cpe.schema";
import { deviceId } from "../../shared/schemas/shared/deviceId.schema";

export function registerWifiRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/wifi",
        summary: "Get Wi-Fi settings",
        tags: ["Wi-Fi"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Wi-Fi configuration", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/{id}/wifi/{band}",
        summary: "Update Wi-Fi configuration for a band",
        tags: ["Wi-Fi"],
        security: [{ bearerAuth: [] }],
        request: {
            params: z.object({ id: deviceId, band: z.string() }),
            body: { content: { "application/json": { schema: z.any() } } },
        },
        responses: {
            202: {
                description: "Wi-Fi update enqueued",
                content: { "application/json": { schema: z.object({ jobId: z.string() }) } },
            },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/cpes/{id}/wifi/job/{jobId}",
        summary: "Check Wi-Fi update job status",
        tags: ["Wi-Fi"],
        security: [{ bearerAuth: [] }],
        request: { params: z.object({ id: deviceId, jobId: z.string() }) },
        responses: {
            200: { description: "Job status", content: { "application/json": { schema: z.any() } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/{id}/wifi/password",
        summary: "Update Wi-Fi password (deprecated)",
        tags: ["Wi-Fi"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Password updated", content: { "application/json": { schema: SuccessMessage } } },
        },
    });

    registry.registerPath({
        method: "post",
        path: "/api/cpes/{id}/wifi/channel",
        summary: "Update Wi-Fi channel (deprecated)",
        tags: ["Wi-Fi"],
        security: [{ bearerAuth: [] }],
        request: { params: getCpeParamsSchema },
        responses: {
            200: { description: "Channel updated", content: { "application/json": { schema: SuccessMessage } } },
        },
    });
}
