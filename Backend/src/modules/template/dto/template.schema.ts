import { z } from "zod";

export const createTemplateSchema = z.object({
    name: z.string().min(3),
    targetVendor: z.string().optional(),
    targetModel: z.string().optional(),
    parameters: z.record(z.string(), z.any()),
    requiredVariables: z.array(z.string()),
});

export const updateTemplateSchema = z.object({
    name: z.string().min(3).optional(),
    targetVendor: z.string().optional(),
    targetModel: z.string().optional(),
    parameters: z.record(z.string(), z.any()).optional(),
    requiredVariables: z.array(z.string()).optional(),
});

export const applyTemplateSchema = z.object({
    templateId: z.string().length(24),
    deviceIds: z.array(z.string()).min(1),
    variables: z.record(z.string(), z.any()),
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type ApplyTemplateInput = z.infer<typeof applyTemplateSchema>;
