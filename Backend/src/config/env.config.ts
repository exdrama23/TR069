import { z } from "zod";
import dotenv from "dotenv";

dotenv.config({ quiet: true });

export const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    METRICS_TOKEN: z.string().optional(),
    DNS_SERVERS: z.string().optional(),
    CORS_ORIGIN: z.string().min(1).default("http://localhost:5173,http://127.0.0.1:5173"),
    MONGODB_URI: z.string().url(),
    REDIS_HOST: z.string().default("localhost"),
    REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
    REDIS_PASSWORD: z.string().optional(),
    REDIS_TLS: z.enum(["true", "false"]).default("false"),
    PG_HOST: z.string().default("localhost"),
    PG_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
    PG_DATABASE: z.string().default("tr069_metrics"),
    PG_USER: z.string().default("postgres"),
    PG_PASSWORD: z.string().default("postgres"),
    TIMESCALE_URL: z.string().url().optional(),
    GENIEACS_URL: z.string().url(),
    GENIEACS_USER: z.string().optional(),
    GENIEACS_PASS: z.string().default(""),
    IXC_URL: z.string().url(),
    IXC_TOKEN: z.string().min(1, "O Token do IXC é obrigatório"),
    IXC_WEBHOOK_SECRET: z.string().min(1, "O Webhook Secret do IXC é obrigatório"),
    JWT_SECRET: z.string().min(32, "O JWT_SECRET deve ter pelo menos 32 caracteres"),
    SHA256_KEY: z.string().min(32, "O SHA256_KEY deve ter pelo menos 32 caracteres"),
    COOKIES_KEY: z.string().min(32, "O COOKIES_KEY deve ter pelo menos 32 caracteres"),
    FRONTEND_URL: z.string().url().default("http://localhost:5173"),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    GOOGLE_REDIRECT_URI_CLIENTE: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function parseEnv(raw: Record<string, string | undefined>) {
    return envSchema.safeParse(raw);
}

const parsed = parseEnv(process.env);

if (!parsed.success) {
    process.stderr.write(`Variáveis de ambiente inválidas ou ausentes: ${JSON.stringify(parsed.error.flatten().fieldErrors)}\n`);
    process.exit(1);
}

export const env = parsed.data;