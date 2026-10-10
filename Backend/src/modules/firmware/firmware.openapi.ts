import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { firmwareUploadSchema, bulkFirmwareUpdateSchema } from "./dto/firmware.schema";

export function registerFirmwareRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/firmwares",
        summary: "List firmware files",
        tags: ["Firmware"],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Firmware list", content: { "application/json": { schema: z.any() } } } },
    });

    registry.registerPath({
        method: "post",
        path: "/api/firmwares/upload",
        summary: "Upload firmware metadata",
        tags: ["Firmware"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "multipart/form-data": { schema: firmwareUploadSchema } } } },
        responses: { 201: { description: "Firmware uploaded", content: { "application/json": { schema: z.any() } } } },
    });

    registry.registerPath({
        method: "post",
        path: "/api/firmwares/bulk-update",
        summary: "Bulk firmware update",
        tags: ["Firmware"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: bulkFirmwareUpdateSchema } } } },
        responses: {
            202: { description: "Bulk update initiated", content: { "application/json": { schema: z.any() } } },
        },
    });
}
