import { z } from "zod";

/** Uma linha do CSV de dispositivos. Colunas: serialNumber, modelName, ipAddress?, pppoeUser?, city?, address?, state? */
export const csvDeviceRowSchema = z.object({
    serialNumber: z.string().trim().min(1, "serialNumber é obrigatório"),
    modelName: z.string().trim().min(1, "modelName é obrigatório"),
    ipAddress: z.string().trim().max(45).optional().or(z.literal("")),
    pppoeUser: z.string().trim().max(128).optional().or(z.literal("")),
    city: z.string().trim().max(128).optional().or(z.literal("")),
    address: z.string().trim().max(256).optional().or(z.literal("")),
    state: z.string().trim().max(32).optional().or(z.literal("")),
});

export type CsvDeviceRow = z.infer<typeof csvDeviceRowSchema>;

export const confirmCsvImportSchema = z.object({
    previewId: z.string().uuid("previewId inválido"),
});

export type ConfirmCsvImport = z.infer<typeof confirmCsvImportSchema>;
