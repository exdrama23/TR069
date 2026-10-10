import { z } from "zod";

export const profileParameterSchema = z.object({
    path: z.string().min(1, "Path é obrigatório"),
    value: z.string().min(1, "Value é obrigatório"),
    type: z.string().default("xsd:string"),
});

export const createProfileSchema = z.object({
    name: z.string().min(1, "Nome é obrigatório"),
    description: z.string().optional(),
    parameters: z.array(profileParameterSchema).default([]),
});

export type CreateProfileInput = z.infer<typeof createProfileSchema>;
