import { z } from "zod";

export const messageTemplateSchema = z.object({
    name: z.string().min(1),
    type: z.string().min(1),
    protocol: z.enum(["USP", "CWMP"]),
    payload: z.string().min(1),
    isDefault: z.boolean().optional(),
    language: z.enum(["javascript", "json", "xml"]).optional(),
});

export const updateMessageTemplateSchema = z.object({
    name: z.string().min(1).optional(),
    type: z.string().optional(),
    protocol: z.enum(["USP", "CWMP"]).optional(),
    payload: z.string().optional(),
    isDefault: z.boolean().optional(),
    language: z.enum(["javascript", "json", "xml"]).optional(),
});

export type MessageTemplateInput = z.infer<typeof messageTemplateSchema>;
export type UpdateMessageTemplateInput = z.infer<typeof updateMessageTemplateSchema>;
