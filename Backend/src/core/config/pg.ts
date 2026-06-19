import { Pool } from 'pg';
import { env } from './env';

const timescaleUrl = process.env.TIMESCALE_URL || `postgresql://${env.PG_USER}:${env.PG_PASSWORD}@${env.PG_HOST}:${env.NODE_ENV === 'test' ? '5433' : '5432'}/${env.PG_DATABASE}`;

export const metricsPool = new Pool({
  connectionString: timescaleUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

metricsPool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client', err);
});
