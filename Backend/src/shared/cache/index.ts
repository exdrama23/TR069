import Redis from 'ioredis';
import redisConfig from '../../infra/redis/config';
import logger from '../../core/logger/logger';

let client: Redis | null = null;

export function getCacheClient(): Redis {
  if (!client) {
    client = new Redis(redisConfig);
    client.on('error', (err) => {
      logger.error({ error: err }, '[Cache] Redis Error');
    });
  }
  return client;
}

export async function closeCacheClient(): Promise<void> {
  if (client) {
    const closing = client;
    client = null;
    try {
      await closing.quit();
    } catch (error) {
      logger.warn({ error }, '[Cache] Falha ao encerrar cliente Redis');
    }
  }
}

export async function setCache(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
  const redis = getCacheClient();
  const serialized = JSON.stringify(value);
  await redis.setex(key, ttlSeconds, serialized);
}

export async function getCache<T>(key: string): Promise<T | null> {
  const redis = getCacheClient();
  const raw = await redis.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function delCache(key: string): Promise<void> {
  const redis = getCacheClient();
  await redis.del(key);
}

export function buildDeviceKey(serialNumber: string, suffix: string): string {
  return `device:${serialNumber}:${suffix}`;
}
