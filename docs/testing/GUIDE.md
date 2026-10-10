# Guia de Teste — Ambiente Isolado

> Atualizado em 2026-10-08 — reflete `tests/docker-compose.test.yml`, `Backend/package.json` e `frontend/vitest.config.ts`.

## Começar em 3 passos (Backend)

### 1. Subir ambiente
```bash
pnpm test:up
# = docker compose -f tests/docker-compose.test.yml up -d
# ou granular: pnpm --filter Backend test:env:up
```
Aguarde healthchecks (mongo, redis, ixc-stub :3002, genieacs-mock :7557, timescaledb).

### 2. Rodar testes
```bash
pnpm --filter Backend test              # unit (Jest, NODE_ENV=test)
pnpm --filter Backend test:integration  # src/tests/integration.test.ts, --coverage=false
pnpm --filter frontend test             # Vitest run
# watch:
pnpm --filter Backend test:watch
pnpm --filter frontend test:watch
```

### 3. Limpar
```bash
pnpm test:down
# = docker compose -f tests/docker-compose.test.yml down -v
```

### Tudo de uma vez
```bash
pnpm test:run
# = pnpm --filter Backend test:full
# test:full = test:env:up + (concurrently "pnpm dev:test" + "wait-on http://127.0.0.1:3001/health http://127.0.0.1:3002/health http://127.0.0.1:7557/health && pnpm test:integration") + test:env:down
```

Dev com backend+frontend juntos (sem Docker, DNS opt-in):
```bash
pnpm dev            # scripts/dev-up.cjs + --parallel Backend+frontend
pnpm test:dev       # test:up + parallel Backend dev:test + frontend dev
```

## O que está sendo testado

- **API real**: `supertest` + Jest contra Express (`createApp()`) e contra GenieACS-mock/IXC-stub.
- **Mongo** (`tr069_acs_test`), **Redis** (fila isolada), **TimescaleDB** (métricas temporais, seed `tests/test-data/timescale-init.sql`).
- **Stubs**: `tests/test-stubs/ixc-stub.ts` (:3002) e `genieacs-mock.ts` (:7557). Frontend usa Vitest + jsdom.

## Serviços Docker (teste)

| Serviço | Host:porta | Descrição |
|---|---|---|
| mongo | 27017 | `tr069_acs_test`, seed `mongo-init.js` |
| redis | 6379 | BullMQ isolado |
| ixc-stub | 3002 | mock Express (`IXC_URL=http://localhost:3002` no `.env.test`) |
| genieacs-mock | 7557 | mock NBI (`GENIEACS_URL=http://localhost:7557`) |
| timescaledb | 5435→5432 | `POSTGRES_DB=tr069_metrics`, seed `timescale-init.sql` |

`Backend/.env.test` (não versionado, exemplo em `tests/TESTING_ENVIRONMENT.md`) deve apontar para esses hosts + `JWT_SECRET/SHA256_KEY/COOKIES_KEY` ≥32 + `IXC_TOKEN/IXC_WEBHOOK_SECRET` dummy.

## Troubleshooting

- `ECONNREFUSED :3001` → backend teste (`dev:test`, `NODE_ENV=test`) ainda subindo; `wait-on` resolve no `test:full`.
- `Invalid environment variables` → confira `Backend/src/config/env.config.ts`: `MONGODB_URI` (url), `GENIEACS_URL` (url), `IXC_URL` (url), `IXC_TOKEN` e `IXC_WEBHOOK_SECRET` obrigatórios mesmo em teste.
- DNS preso (Docker fechado): `DNS_SERVERS="8.8.8.8,1.1.1.1"` (opt-in, suportado no env).
- Stubs sem `/health` → `docker logs tr069_ixc_stub_test / tr069_genieacs_mock_test`; stubs instalam `express+tsx` no entrypoint.
- Timescale `5435` (teste) ≠ `5432` (prod) — não confundir com `docker-compose.prod.yml`.
- Frontend `VITE_API_URL`: `/api` em prod (nginx proxy), `http://localhost:3001/api` em dev.

## Documentação completa

- `tests/TESTING_ENVIRONMENT.md` — arquitetura, stubs, dados, cenários NOC (`demo_noc.ts`, `massive_populate_noc.ts`, `populate-metrics.ts`).
- Swagger vivo: `http://localhost:3001/api-docs` / `/api-docs.json`.
