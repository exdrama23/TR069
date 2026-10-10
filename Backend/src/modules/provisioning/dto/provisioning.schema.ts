import { z } from "zod";

export const presetSchema = z.object({
    name: z.string().min(3),
    conditions: z.record(z.string(), z.any()),
    configTemplateId: z.string().length(24),
    priority: z.number().default(0),
    enabled: z.boolean().default(true),
});

export type PresetInput = z.infer<typeof presetSchema>;
