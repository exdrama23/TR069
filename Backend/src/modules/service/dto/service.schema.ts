import { z } from "zod";
import { SCRIPT_LIMITS, SUPPORTED_LANGUAGES } from "../script-engine/types";

export const languageSchema = z.enum(SUPPORTED_LANGUAGES);

export const serviceVariableSchema = z.object({
    key: z.string().min(1),
    label: z.string().default(""),
    type: z.enum(["string", "number", "boolean"]),
    required: z.boolean().default(false),
});

export const createDefinitionSchema = z.object({
    name: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
    description: z.string().optional(),
    script: z.string().default(""),
    language: languageSchema.default("javascript"),
    variables: z.array(serviceVariableSchema).default([]),
});

export const updateDefinitionSchema = createDefinitionSchema.partial();

export const createInstanceSchema = z.object({
    definitionId: z.string().length(24, "ID da definição inválido"),
    deviceId: z.string().min(1, "ID do dispositivo é obrigatório"),
    serialNumber: z.string().optional(),
    variableValues: z.record(z.string(), z.string()).default({}),
});

export const validateScriptSchema = z.object({
    script: z.string().max(SCRIPT_LIMITS.maxChars, `Script excede limite de ${SCRIPT_LIMITS.maxChars} caracteres`),
    language: languageSchema,
    variables: z.array(z.string()).optional(),
    extraPathPrefixes: z.array(z.string()).optional(),
});

export type CreateDefinitionInput = z.infer<typeof createDefinitionSchema>;
export type UpdateDefinitionInput = z.infer<typeof updateDefinitionSchema>;
export type CreateInstanceInput = z.infer<typeof createInstanceSchema>;
export type ValidateScriptInput = z.infer<typeof validateScriptSchema>;
