import { z } from "zod";

export const cpeStatusEnum = z.enum(["Online", "Offline", "Warning"]);

export const cpeModelSchema = z.object({
    _id: z.string(),
    serialNumber: z.string(),
    modelName: z.string(),
    manufacturer: z.string().optional(),
    productClass: z.string().optional(),
    hardwareVersion: z.string().optional(),
    softwareVersion: z.string().optional(),
    ipAddress: z.string().optional(),
    status: cpeStatusEnum,
    lastInform: z.string().datetime().optional(),
    uptime: z.number().optional(),
    connectionRequestURL: z.string().optional(),
    tags: z.array(z.string()).optional(),
});

export type CpeModel = z.infer<typeof cpeModelSchema>;
