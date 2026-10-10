import { z } from "zod";

export const createUserSchema = z.object({
    name: z.string().min(1, "Nome é obrigatório"),
    email: z.string().email("Email inválido"),
    password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
    accessLevelId: z.string().length(24, "ID do nível de acesso inválido"),
    isActive: z.boolean().optional(),
});

export const updateUserSchema = z.object({
    name: z.string().min(1).optional(),
    email: z.string().email("Email inválido").optional(),
    password: z.string().min(6).optional(),
    accessLevelId: z.string().length(24).optional(),
    isActive: z.boolean().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
