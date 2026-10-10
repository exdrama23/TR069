import { z } from "zod";

export const bulkActionStatusSchema = z.enum(["Programado", "Em Execução", "Concluído", "Falha"]);

export const createBulkActionSchema = z.object({
    name: z.string().min(1, "Nome é obrigatório"),
    description: z.string().optional(),
    type: z.string().min(1, "Tipo é obrigatório"),
    devicesCount: z.number().int().min(0),
    start: z.string().min(1),
    end: z.string().min(1),
    status: bulkActionStatusSchema.optional(),
    payload: z.string().min(1),
    deviceIds: z.array(z.string()).default([]),
});

export type CreateBulkActionInput = z.infer<typeof createBulkActionSchema>;
