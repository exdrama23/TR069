import { z } from "zod";

const emailSchema = z.string().email("Email inválido").trim().toLowerCase();
const passwordSchema = z.string().min(1, "Senha é obrigatória");
const booleanSchema = z.boolean().optional();
const codigoSchema = z.string().min(1, "Código é obrigatório");
const tokenSchema = z.string().min(1, "Token é obrigatório");

export const loginSchema = z.object({
    email: emailSchema,
    password: passwordSchema,
    lembreMe: booleanSchema,
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
    name: z.string().min(1, "Nome é obrigatório").trim(),
    email: emailSchema,
    password: passwordSchema,
    accessLevelId: z.string().optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const resendCodeSchema = z.object({
    email: emailSchema,
});
export type ResendCodeInput = z.infer<typeof resendCodeSchema>;

export const confirmRegisterSchema = z.object({
    email: emailSchema,
    codigo: codigoSchema,
});
export type ConfirmRegisterInput = z.infer<typeof confirmRegisterSchema>;

export const forgetPasswordSchema = z.object({
    email: emailSchema,
});
export type ForgetPasswordInput = z.infer<typeof forgetPasswordSchema>;

export const resetPasswordSchema = z.object({
    email: emailSchema,
    token: tokenSchema,
    novaSenha: passwordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const removeAccountSchema = z.object({
    senha: z.string().optional(),
});
export type RemoveAccountInput = z.infer<typeof removeAccountSchema>;

export const updateMfaSchema = z.object({
    ativo: z.boolean({ required_error: "Campo ativo é obrigatório" }),
});
export type UpdateMfaInput = z.infer<typeof updateMfaSchema>;

export const loginMfaSchema = z.object({
    codigo: codigoSchema,
    lembreMe: booleanSchema,
});
export type LoginMfaInput = z.infer<typeof loginMfaSchema>;
