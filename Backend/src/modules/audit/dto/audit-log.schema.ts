import { z } from "zod";

export const auditLogModelSchema = z.object({
    _id: z.string(),
    action: z.string(),
    user: z.string(),
    deviceId: z.string().optional(),
    targetId: z.string().optional(),
    details: z.any().optional(),
    ip: z.string().optional(),
    timestamp: z.string().datetime(),
});

export type AuditLogModel = z.infer<typeof auditLogModelSchema>;
