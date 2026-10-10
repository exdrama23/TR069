import { z } from "zod";

export const requestBackupSchema = z.object({
    deviceId: z.string().min(1, "deviceId é obrigatório"),
});

export const massBackupSchema = z.object({
    deviceIds: z.array(z.string()).min(1, "Ao menos um deviceId é obrigatório"),
});

export const restoreBackupParamsSchema = z.object({
    id: z.string().min(1),
});

export const getDownloadUrlParamsSchema = z.object({
    id: z.string().min(1),
});

export const listBackupsParamsSchema = z.object({
    deviceId: z.string().min(1),
});

export type MassBackupInput = z.infer<typeof massBackupSchema>;
