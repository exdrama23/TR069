import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3001),
  MONGODB_URI: z.string().url(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  GENIEACS_URL: z.string().url(),
  GENIEACS_USER: z.string().optional(),
  GENIEACS_PASS: z.string().default(''),
  IXC_URL: z.string().url(),
  IXC_TOKEN: z.string(),
  ZABBIX_URL: z.string().url().optional(),
  ZABBIX_USER: z.string().optional(),
  ZABBIX_PASS: z.string().default(''),
  ZABBIX_SERVER: z.string().default('localhost'),
  ZABBIX_PORT: z.coerce.number().default(10051),
  JWT_SECRET: z.string().min(32),
  IXC_WEBHOOK_SECRET: z.string().default(''),
  PG_USER: z.string().default('postgres'),
  PG_PASSWORD: z.string().default('postgres'),
  PG_HOST: z.string().default('localhost'),
  PG_DATABASE: z.string().default('tr069_metrics'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
