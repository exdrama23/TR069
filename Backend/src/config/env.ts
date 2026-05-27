import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().transform(Number).default('3001'),
  MONGODB_URI: z.string().url(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().transform(Number).default('6379'),
  GENIEACS_URL: z.string().url(),
  GENIEACS_USER: z.string().optional(),
  GENIEACS_PASS: z.string().optional(),
  IXC_URL: z.string().url(),
  IXC_TOKEN: z.string(),
  ZABBIX_URL: z.string().url().optional(),
  ZABBIX_USER: z.string().optional(),
  ZABBIX_PASS: z.string().optional(),
  ZABBIX_SERVER: z.string().default('localhost'),
  ZABBIX_PORT: z.string().transform(Number).default('10051'),
  JWT_SECRET: z.string().min(32),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
