import { z } from "zod";

export const credentialTypeSchema = z.enum(["IXC", "GENIEACS", "SNMP", "OTHER"]);

export const createCredentialSchema = z.object({
    name: z.string().min(1, "Nome é obrigatório"),
    type: credentialTypeSchema,
    url: z.string().url("URL inválida").optional().or(z.literal("")),
    username: z.string().optional(),
    password: z.string().optional(),
    token: z.string().optional(),
    isActive: z.boolean().optional(),
});

export const updateCredentialSchema = z.object({
    name: z.string().min(1).optional(),
    type: credentialTypeSchema.optional(),
    url: z.string().url("URL inválida").optional().or(z.literal("")),
    username: z.string().optional(),
    password: z.string().optional(),
    token: z.string().optional(),
    isActive: z.boolean().optional(),
});

export type CreateCredentialInput = z.infer<typeof createCredentialSchema>;
export type UpdateCredentialInput = z.infer<typeof updateCredentialSchema>;
