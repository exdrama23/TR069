import { RedisOptions } from 'ioredis';
import { env } from '../../config/env.config';

/**
 * Configuração única do Redis (ioredis + BullMQ).
 * Todos os queues/workers e o cache devem importar daqui —
 * nada de blocos `redisConfig` locais espalhados pelos módulos.
 */
const redisConfig: RedisOptions = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  // undefined quando ausente: ioredis/BullMQ ignoram e conectam sem auth (dev/test).
  password: env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
};

export default redisConfig;
