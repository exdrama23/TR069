import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import {
    requestBackupSchema,
    massBackupSchema,
    restoreBackupParamsSchema,
    getDownloadUrlParamsSchema,
    listBackupsParamsSchema,
} from "./dto/backup.schema";

export function registerBackupRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/backups/device/{deviceId}",
        summary: "List backups for a device",
        tags: ["Backups"],
        security: [{ bearerAuth: [] }],
        request: { params: listBackupsParamsSchema },
        responses: { 200: { description: "Backups list", content: { "application/json": { schema: z.any() } } } },
    });
    registry.registerPath({
        method: "get",
        path: "/api/backups/download-url/{id}",
        summary: "Get backup download URL",
        tags: ["Backups"],
        security: [{ bearerAuth: [] }],
        request: { params: getDownloadUrlParamsSchema },
        responses: { 200: { description: "Download URL", content: { "application/json": { schema: z.any() } } } },
    });
    registry.registerPath({
        method: "post",
        path: "/api/backups/restore/{id}",
        summary: "Restore a device backup",
        tags: ["Backups"],
        security: [{ bearerAuth: [] }],
        request: { params: restoreBackupParamsSchema },
        responses: { 200: { description: "Restore initiated", content: { "application/json": { schema: z.any() } } } },
    });

    registry.registerPath({
        method: "post",
        path: "/api/backups/request",
        summary: "Request a device backup",
        tags: ["Backups"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: requestBackupSchema } } } },
        responses: { 202: { description: "Backup requested", content: { "application/json": { schema: z.any() } } } },
    });

    registry.registerPath({
        method: "post",
        path: "/api/backups/mass-backup",
        summary: "Request backup for multiple devices",
        tags: ["Backups"],
        security: [{ bearerAuth: [] }],
        request: { body: { content: { "application/json": { schema: massBackupSchema } } } },
        responses: {
            202: { description: "Mass backup requested", content: { "application/json": { schema: z.any() } } },
        },
    });
}
