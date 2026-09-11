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

import { bootstrap } from './server';

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to bootstrap server', error);
  process.exit(1);
});
