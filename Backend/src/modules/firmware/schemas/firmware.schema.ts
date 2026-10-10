import { z } from "zod";

export const firmwareUploadSchema = z.object({
    vendor: z.string().min(1),
    productClass: z.string().min(1),
    hardwareVersion: z.string().min(1),
    softwareVersion: z.string().min(1),
    md5Checksum: z.string().length(32, "MD5 deve ter 32 caracteres hexadecimais"),
    uploadedBy: z.string().optional(),
});

export const bulkFirmwareUpdateSchema = z.object({
    firmwareId: z.string().min(1),
    deviceIds: z.array(z.string()).min(1, "Ao menos um deviceId é obrigatório"),
});

export type BulkFirmwareUpdateInput = z.infer<typeof bulkFirmwareUpdateSchema>;
