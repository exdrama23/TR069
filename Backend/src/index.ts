/**
 * Entry point — Fase 4 (thin bootstrap)
 *
 * Antes: 136 linhas com Express + CORS + rateLimit + 19 rotas + Swagger + 8 workers + Socket.io
 * Depois: 10 linhas — delega para `server.ts` e `app.ts`
 *
 * Benefícios:
 * - `import { createApp } from './app'` em testes sem side-effects de DB/Workers
 * - `import { bootstrap } from './server'` para testes E2E
 * - `index.ts` só orquestra, não contém regra
 */

import dns from 'dns';
import { env } from './config/env.config';
import { bootstrap } from './server';

// DNS explícito (opt-in via DNS_SERVERS): imuniza o boot contra resolver
// local morto — ex.: stub 127.0.0.1 do Docker com o Docker fechado.
if (env.DNS_SERVERS) {
  dns.setServers(env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to bootstrap server', error);
  process.exit(1);
});
