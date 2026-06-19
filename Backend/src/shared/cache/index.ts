import Redis from 'ioredis';
import redisConfig from '../../core/config/redis';

let client: Redis | null = null;

export function getCacheClient(): Redis {
  if (!client) {
    client = new Redis(redisConfig);
    client.on('error', (err) => {
      console.error('[Cache] Redis Error:', err.message);
    });
  }
  return client;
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
