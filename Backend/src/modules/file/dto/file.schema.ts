import { z } from "zod";

export const fileTypeSchema = z.enum(["FIRMWARE", "CONFIG", "LOG", "OTHER"]);

export const createFileSchema = z.object({
    name: z.string().min(1, "Nome é obrigatório"),
    type: fileTypeSchema,
    size: z.number().int().min(0),
    url: z.string().min(1, "URL é obrigatório"),
    version: z.string().optional(),
});

export type CreateFileInput = z.infer<typeof createFileSchema>;
