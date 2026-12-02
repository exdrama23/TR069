import { z } from "zod";

/**
 * Configuração do seed — separada do `env.config.ts` de propósito.
 *
 * O seed roda como script (`tsx src/seed.ts`) e não deve exigir GenieACS, IXC,
 * JWT etc. só para criar o nível Administrador e o primeiro usuário. Aqui só
 * entram as variáveis que o seed realmente usa, validadas com Zod.
 */

export class SeedConfigError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "SeedConfigError";
    }
}

export interface SeedConfig {
    nodeEnv: "development" | "test" | "production";
    mongodbUri: string;
    adminEmail: string;
    adminPassword: string;
    adminName: string;
}

const WEAK_PASSWORDS = new Set([
    "admin_password_2026",
    "mudar123",
    "password",
    "senha123",
    "12345678",
    "123456789012",
    "changeme",
]);

const seedSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    MONGODB_URI: z
        .string()
        .min(1, "MONGODB_URI é obrigatório")
        .refine(value => /^mongodb(\+srv)?:\/\//.test(value), "MONGODB_URI deve começar com mongodb:// ou mongodb+srv://"),
    SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().email("SEED_ADMIN_EMAIL inválido"),
    SEED_ADMIN_PASSWORD: z
        .string()
        .min(12, "SEED_ADMIN_PASSWORD deve ter pelo menos 12 caracteres")
        .refine(value => !WEAK_PASSWORDS.has(value.toLowerCase()), "SEED_ADMIN_PASSWORD é uma senha conhecida/fraca"),
    SEED_ADMIN_NAME: z.string().trim().min(1).default("Administrador Sistema"),
});

type SeedEnv = Record<string, string | undefined>;

/**
 * Resolve e valida a configuração do seed.
 *
 * Regras:
 * - produção exige `ALLOW_SEED_IN_PRODUCTION=true` explícito;
 * - credenciais sempre vêm do ambiente, nunca do código;
 * - senha tem mínimo de 12 caracteres e não pode ser uma senha conhecida.
 */
export function resolveSeedConfig(raw: SeedEnv): SeedConfig {
    const nodeEnv = (raw.NODE_ENV || "development") as SeedConfig["nodeEnv"];

    if (nodeEnv === "production" && raw.ALLOW_SEED_IN_PRODUCTION !== "true") {
        throw new SeedConfigError(
            "Seed bloqueado em produção. Defina ALLOW_SEED_IN_PRODUCTION=true conscientemente para executar.",
        );
    }

    const parsed = seedSchema.safeParse(raw);
    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        const field = issue?.path.join(".") || "ambiente";
        throw new SeedConfigError(`Configuração de seed inválida — ${field}: ${issue?.message ?? "valor inválido"}`);
    }

    return {
        nodeEnv: parsed.data.NODE_ENV,
        mongodbUri: parsed.data.MONGODB_URI,
        adminEmail: parsed.data.SEED_ADMIN_EMAIL,
        adminPassword: parsed.data.SEED_ADMIN_PASSWORD,
        adminName: parsed.data.SEED_ADMIN_NAME,
    };
}
