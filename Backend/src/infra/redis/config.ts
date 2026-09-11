import { RedisOptions } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const redisConfig: RedisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  maxRetriesPerRequest: null, 
};

export default redisConfig;
