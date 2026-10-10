# TR-069: Sistema de Gerenciamento Avançado de CPEs — Documentação Completa

> Atualizado em 2026-10-08 — reflete o código real do monorepo (`Backend/`, `frontend/`, `tests/`, `docker-compose.prod.yml`).

## Índice

1. [Visão Geral](#visão-geral)
2. [Objetivo Final](#objetivo-final)
3. [Tecnologias Utilizadas](#tecnologias-utilizadas)
4. [Arquitetura do Sistema](#arquitetura-do-sistema)
5. [Funcionalidades Principais](#funcionalidades-principais)
6. [Estrutura de Pastas (real)](#estrutura-de-pastas-real)
7. [Fluxo de Dados](#fluxo-de-dados)
8. [Setup e Execução](#setup-e-execução)
9. [Roadmap de Desenvolvimento](#roadmap-de-desenvolvimento)
10. [Status Atual](#status-atual)
11. [Próximos Passos](#próximos-passos)

---

## Visão Geral

**TR-069** é um ecossistema completo de gerenciamento de CPEs (ONUs, roteadores) via **TR-069 / CWMP**, operado por NOCs para gerenciar milhares de dispositivos de forma centralizada, segura e resiliente.

O backend atua como **orquestrador sobre o GenieACS NBI (porta 7557)**: traduz TR-181/TR-098 em API REST modular, com filas BullMQ para não saturar o CWMP, TimescaleDB para telemetria e EventBus para auditoria.

### O que é TR-069?

Padrão Broadband Forum para gerenciamento remoto de CPEs: configuração remota, coleta de métricas, RPCs (reboot, factory reset, setParameterValues), firmware upgrade e diagnóstico.

---

## Objetivo Final

Plataforma centralizada NOC com:

- **Segurança**: Argon2, JWT + refresh rotativo + sessões multi-device, MFA, logout global por `tokenVersion`, CSRF, rate-limit, Helmet, CORS whitelist.
- **Resiliência**: Circuit Breaker + retry exponencial com jitter sobre GenieACS; BullMQ com retry/backoff.
- **Escalabilidade**: Arquitetura modular (22 domínios), processamento assíncrono (8 workers), cache Redis, índices Mongo.
- **Real-time**: Socket.io + React Query; `/metrics` Prometheus; `/health`; Swagger em `/api-docs`.
- **Auditoria completa**: EventBus → Mongo (`audit.subscriber`) + socket subscriber.

Diferencial: customizado para TR-069 e integrado ao ecossistema local (GenieACS, IXC Soft). Zabbix citado em docs antigas não possui integração ativa no código atual.

---

## Tecnologias Utilizadas

### Backend (Node.js + TypeScript)

| Componente | Tecnologia | Versão | Propósito |
|---|---|---|---|
| Runtime | Node.js | 24.x (`engines`) | Execução servidor |
| Linguagem | TypeScript | 5.9 | Type-safe |
| Framework | Express | 5.2.1 | REST API (`createApp()` em `app.ts`) |
| DI | tsyringe | 4.10 | IoC em todos os módulos |
| DB primária | MongoDB | 7 | Usuários, sessões, audit, templates |
| ODM | Mongoose | 9.3 | Models + repositories |
| Métricas | TimescaleDB (PG15) | `pg` 8.20 | Séries temporais NOC |
| Cache/Queue | Redis 7 + BullMQ | 5.71 / ioredis 5.10 | Cache CPE, filas, rate-limit; `REDIS_TLS` p/ cloud |
| Auth | Argon2 + JWT | argon2 0.44, jsonwebtoken 9 | Hash + access/refresh + MFA |
| HTTP | Axios | 1.13 | GenieACS NBI + IXC |
| Validação | Zod | 3.25 | env + DTOs + webhooks |
| Docs API | zod-to-openapi + swagger-ui-express | 7.3 / 5.0 | `/api-docs` e `/api-docs.json` |
| Segurança HTTP | Helmet, cors, express-rate-limit, cookie-parser | 8.2 / 2.8 / 8.5 | Headers, CORS, limite 300/15min global |
| Real-time | Socket.io | 4.8 | Eventos NOC |
| Logger | Pino | 10.3 | Estruturado |
| Métricas | prom-client | 15.1 | `/metrics` (opcional `METRICS_TOKEN`) |
| Upload/CSV | Multer 2.1, csv-parse 7 | — | firmware em disco, csv-import em memória 5MB |
| Diagnóstico | ping 1.0 | — | ping/traceroute via `diagnostic.service` |
| Testes | Jest 30 + ts-jest + supertest + concurrently + wait-on | — | unit + integração |

### Frontend (React + Vite)

| Componente | Tecnologia | Propósito |
|---|---|---|
| Framework | React 19.2 + React DOM | UI |
| Build | Vite 8 | dev + build |
| Linguagem | TypeScript 5.9 | strict |
| Estilo | Tailwind 4 + tailwind-merge + clsx | utility-first |
| Ícones/anim | lucide-react, framer-motion | UI |
| Roteamento | React Router DOM 7 | lazy routes em `routes/index.tsx` |
| Data | TanStack React Query 5 + Axios + socket.io-client | cache + polling + real-time |
| Mapas/topo | Leaflet + react-leaflet, @xyflow/react | mapa CPEs + topologia |
| Gráficos | Highcharts, Recharts, FusionCharts | dashboards (legado triplo — consolidar) |
| Editor | @monaco-editor/react | script-engine |
| 3D | @google/model-viewer | visualização dispositivo |
| Testes | Vitest 4 + Testing Library + jsdom | unit/componente |

Rotas frontend reais (`routes/index.tsx`): `/login` (pública), `/status` (pública), protegidas em `Layout`: `/dashboard`, `/devices`, `/devices/:id` (abas: Actions, WiFi, Diagnostic, Logs, History, ConnectedDevices, CustomRPCs, Discovery, Survey, Ports, Location, Topology), `/services`, `/bulk-actions`, `/automations` (=provisioning), `/audit`, `/users`, `/access-levels`, `/settings`, `/map`, `/credentials`, `/files/*`, `/firmware`, `/backups`, `/templates`, `/provisioning-presets`.

### Integrações Externas

| Serviço | Propósito | Protocolo |
|---|---|---|
| GenieACS NBI | Gerência TR-069 real | HTTP `GENIEACS_URL` (prod `https://genieacs.seudominio.com.br`) + `genie-nbi.adapter` com breaker |
| IXC Soft | ERP telecom | REST + `POST /api/webhooks/ixc` com `X-IXC-Webhook-Secret` |
| GenieACS/IXC → automations | Hook provisionamento | `POST /api/automations/hook` com `X-Webhook-Secret` |

### Infraestrutura

| Ferramenta | Propósito |
|---|---|
| Docker + Compose | `docker-compose.prod.yml` (mongo/redis/timescale + backend + frontend nginx) e `tests/docker-compose.test.yml` |
| pnpm 10 workspace | monorepo `tr069-project` |
| Vercel | só frontend (`vercel.json`: build `frontend/dist`) — backend é Docker/VPS |
| GH Actions | CI Node 20/24, pnpm, dockerfiles, tsconfigs (ver `.github/workflows/`) |

---

## Arquitetura do Sistema

```
FRONTEND (React+Vite) — Dashboard NOC
        |  REST /api/* (same-origin /api via nginx em prod) + Socket.io
        v
BACKEND API (Express 5 — app.ts → server.ts → workers.ts)
 - applyRoute(): auth+csrf default, roles, Zod validate, rate-limit
 - Controllers finos → Services → Repositories → Mongo
 - Queues BullMQ (8 workers) → GenieACS NBI via Adapter+Breaker+Retry
 - EventBus → Audit Mongo + Socket
        |
 +------+--------+--------------+
 | MongoDB 7     | Redis 7      | TimescaleDB PG15
 | (domínio)     | (cache/fila) | (telemetria)
```

Modular Clean Architecture: `core/` (di, middleware, events, logger, sockets, openapi), `infra/` (database, redis, cache, queues/registry, resilience, metrics), `integrations/` (genieacs, ixc), `modules/` (22 domínios), `tasks/` (schedulers). Detalhe de padrões em `docs/Padrao_do_projeto.md`.

---

## Funcionalidades Principais

### 1. CPEs (`/api/cpes`)
Listar (Mongo+GenieACS, filtros serial/model/firmware/status/ip/pppoe/mac), detalhe, criar (pending), update, delete, `POST /:id/reboot`, `POST /:id/sync`, `POST /schedule`, `GET /:id/health|logs`, `GET /:id/connected-devices|ports|discovery|location`, `POST /:id/diagnostics/ping|traceroute`, `GET /:id/diagnostics/:type`, `POST /custom-rpc`, `GET /:id/rpc-parameters`.

### 2. WiFi (`/api/cpes/:id/wifi` — `wifiRoutes` montado sob `/api/cpes`)
Transparente TR-181/TR-098. `GET /:id/wifi`, `POST /:id/wifi/:band` (2.4ghz|5ghz → 202 `{jobId}` BullMQ), `GET /:id/wifi/job/:jobId`. Troca de senha sem expor atual (filtro `KeyPassphrase/Security`).

### 3. Dashboard/Monitoring (`/api/monitoring`)
`GET /summary` (online/offline/warning), `GET /history/:serialNumber?interval=`, `GET /alerts/active`, `GET /integrations` (saúde GenieACS/IXC). Frontend `/dashboard` com Highcharts/Recharts.

### 4. Bulk Actions (`/api/bulk-actions`)
`POST /` (name, action, deviceIds, scheduledFor), `GET /`, `DELETE /:id`. Scheduler + worker evitam saturar CWMP. CSV import (`/api/csv-import/preview|confirm|status/:jobId`, 5MB) alimenta lotes.

### 5. Provisionamento/Automations (`/api/automations`)
`GET /`, `POST /`, `PATCH /:id/toggle`, `DELETE /:id`, `POST /hook` (GenieACS/IXC, sem JWT, com secret). Frontend `/automations` + `/provisioning-presets`.

### 6. Firmware (`/api/firmwares`)
`GET /`, `POST /upload` (multipart `uploads/firmwares/`, 3/5min), `POST /bulk-update` (firmwareId + deviceIds + scheduleFor). Monitor `MassUpdateMonitor`.

### 7. Backup (`/api/backups`)
`GET /device/:deviceId`, `POST /request` (5/min), `POST /mass-backup`, `GET /download-url/:id`, `POST /restore/:id`. Rotação via task.

### 8. Services + Script Engine (`/api/services`)
`definitions` (CRUD), `instances` (list/get/create/retry), `POST /validate-script` (30/min), `POST /test-script` (10/min). Parsers JS (acorn), Python, Go + whitelist + testes `parsers.test.ts`.

### 9. Auth (`/api/auth` — 16 rotas)
`POST /login` (5/15min), `POST /refresh`, `POST /logout`, `POST /logout/global`, `GET /me`, `GET /sessions`, `GET /sessions/:id`, `DELETE /sessions/:id`, `POST /register|/register/resend|/register/confirm` (código), `POST /password/forget|/password/reset`, `DELETE /account`, `PUT /mfa`, `POST /mfa/verify`. Argon2, sessões revogáveis, `tokenVersion`.

### 10. Usuários (`/api/users`), Settings, Audit, Map, Credentials, Profiles, Files, Templates, Message-Templates
CRUDs padrão + `GET /users/levels`, `GET /map/cpes` (Leaflet), `POST /templates/apply` (bulk), `GET /audit` + `GET /audit/device/:deviceId`, `GET /settings|POST|PUT|DELETE /` por `key`.

### 11. Webhooks/Status/Files
`POST /api/webhooks/ixc` (30/min, secret), `GET /api/status` (página `/status` pública), `GET/POST/DELETE /api/files`, `GET /health`, `GET /metrics`, `GET /api-docs`.

---

## Estrutura de Pastas (real)

```
TR069/
  package.json (workspace, scripts infra/dev/build/lint)
  pnpm-workspace.yaml, pnpm-lock.yaml
  docker-compose.prod.yml, vercel.json (frontend), .env.example
  Backend/ (Dockerfile multi-stage Node24, package.json, jest.config.ts)
    src/
      app.ts / server.ts / index.ts / workers.ts / seed.ts
      config/env.config.ts
      core/di|middleware|events|logger|sockets|utils|config/openapi
      infra/database|redis|cache|queues|resilience|metrics
      integrations/genieacs|ixc
      modules/auth|cpe|wifi|monitoring|provisioning|bulk-action|firmware|
              backup|template|service|webhook|audit|user|credential|profile|
              settings|file|map|message-template|csv-import|status|notification
      tasks/ + tests/
  frontend/ (Dockerfile nginx, vite.config.ts, vitest.config.ts)
    src/App.tsx, main.tsx, routes/, modules/*, shared/components, hooks/, lib/, types/
  tests/ (docker-compose.test.yml, TESTING_ENVIRONMENT.md, test-data/, test-stubs/ixc-stub,genieacs-mock)
  docs/ (esta doc, Padrao_do_projeto, REQUIREMENTS, testing/GUIDE, api/)
  scripts/ (dev-up.cjs)
```

Cada módulo segue: `*.controller.ts`, `services/`, `*.repository.ts`, `*.model.ts`, `*.routes.ts` (só `applyRoute`), `*.module.ts` (DI), `dto/*.schema.ts` + `schemas/`, `*.openapi.ts`, `queues/*.queue|worker.ts` quando assíncrono.

---

## Fluxo de Dados

### 1. Auth
`POST /api/auth/login` → `AuthController.login` → `AuthSessionService` (Argon2 verify, cria session Mongo + Redis `tokenVersion`, access JWT HS256 + refresh cookie assinado) → frontend `useAuth` + `Authorization: Bearer` ou cookie. `authMiddleware` verifica JWT e `tokenVersion`; `csrfMiddleware` exige `X-XSRF-TOKEN` em mutações.

### 2. Comando (ex: reboot)
`POST /api/cpes/:id/reboot` → `applyRoute(auth+csrf+rateLimit)` → `CpeController.reboot` → `CpeCommandService` → `GenieAcsService.createTask` → `genie-nbi.adapter` (axios via CircuitBreaker+retry) → GenieACS NBI 7557 → job BullMQ monitora → `AuditLog` via EventBus → socket notifica → React Query atualiza.

### 3. WiFi dual-band
`POST /api/cpes/:id/wifi/2.4ghz` → Zod parse → `wifiConfigQueue.add` → 202 `{jobId}` → `wifi.worker` chama `WifiConfigService` (Strategy+Builder+Adapter) → GenieACS `setParameterValues` → `GET /wifi/job/:jobId` com `job.getState()`.

### 4. IXC webhook
`IXC → POST /api/webhooks/ixc (X-IXC-Webhook-Secret)` → `validateIxcWebhook` → `WebhookController.ixcWebhook` (Zod) → `IxcService` atualiza Mongo + correlaciona CPE → EventBus audit + socket.

### 5. Auditoria
Qualquer mutação publica `DomainEvent` → `audit.subscriber` persiste Mongo → `GET /api/audit`.

---

## Setup e Execução

### Pré-requisitos
Node 24, pnpm 10, Docker + Compose, Git.

### 1. Infra + install + dev (raiz)
```bash
pnpm infrastructure:up   # tests/docker-compose.test.yml: mongo redis timescaledb genieacs-mock ixc-stub
pnpm install
pnpm dev                 # Backend :3001 + frontend :5173 (scripts/dev-up.cjs)
```
Backend `http://localhost:3001`, frontend `http://localhost:5173`. Swagger `http://localhost:3001/api-docs`.

### 2. Env (obrigatórias — `Backend/src/config/env.config.ts` falha se ausente)
`MONGODB_URI, GENIEACS_URL, IXC_URL, IXC_TOKEN, IXC_WEBHOOK_SECRET, JWT_SECRET≥32, SHA256_KEY≥32, COOKIES_KEY≥32`. Opcionais/com default: `PORT=3001, CORS_ORIGIN, REDIS_HOST/PORT/PASSWORD/TLS, PG_HOST/DATABASE/USER/PASSWORD, GENIEACS_USER/PASS, FRONTEND_URL, GOOGLE_*, RESEND_API_KEY, METRICS_TOKEN, DNS_SERVERS`. Modelo completo em `.env.example` (prod) — copie para `.env` na raiz para `docker-compose.prod.yml`.

### 3. Seed
```bash
pnpm --filter Backend seed
# admin@tr069.com.br / alec@acesso.net (ver seed.ts para senhas atuais)
```

### 4. Testes
```bash
pnpm test:up && pnpm test:run && pnpm test:down
# ou
pnpm --filter Backend test              # unit (Jest)
pnpm --filter Backend test:integration   # precisa test:env saudável
pnpm --filter Backend test:full          # up + wait-on :3001/:3002/:7557 + integration + down
pnpm --filter frontend test             # Vitest
```
Guia rápido em `docs/testing/GUIDE.md`, completo em `tests/TESTING_ENVIRONMENT.md`.

### 5. Build prod
```bash
pnpm build                    # Backend tsc + frontend vite
docker compose -f docker-compose.prod.yml up -d --build
```
Backend `127.0.0.1:3001` (healthcheck wget `/health`), frontend `:80` nginx com proxy `/api` → backend (same-origin, sem CORS). Frontend isolado também deployável na Vercel.

---

## Roadmap de Desenvolvimento

### Fase 1: Core (concluída)
Monorepo pnpm, Express+TS+DI, Mongo/Redis/Timescale, GenieACS+IXC adapters, Auth Argon2+MFA+sessões, audit EventBus, 22 módulos, 8 workers, Swagger, `/metrics`.

### Fase 2: Confiabilidade (concluída)
Docker test isolado + stubs, Jest integração, retry/breaker, `test:full` com wait-on, índices Mongo, graceful shutdown, Redis central com senha/TLS.

### Fase 3: Avançado (parcial — código atual)
Socket.io, bulk+firmware+backup+wifi filas, diagnostics, RBAC/roles, WiFi TR-181/098, firmware bulk, backup/restore, script-engine JS/Py/Go, mapa Leaflet, csv-import, status page. Falta: export PDF/Excel, dashboard customizável, consolidação de libs de chart (hoje 3).

### Fase 4: Performance/Observabilidade (futuro)
Cache distribuído completo, OpenTelemetry tracing, dashboards Grafana sobre `/metrics`, health avançado, load test 16k.

### Fase 5: Segurança/Compliance (futuro)
E2E encryption, RBAC granular completo, LDAP, GDPR, backup/DR automatizado.

---

## Status Atual (2026-10-08)

Concluído: arquitetura modular DI, 22 domínios, auth moderna (Argon2/MFA/sessões), GenieACS resiliente, 8 filas BullMQ, Timescale telemetria, audit EventBus, Swagger, prod compose com auth nos bancos, build verde.

Em progresso: cobertura de testes (specs novos em `auth/services/*.spec`, `cpe/services/*`, `wifi.strategy.spec`, `metrics/status/csv-import.test`), CI/CD, consolidação frontend (charts triplos, `dto` vs `schemas` duplicados em audit/backup/firmware).

Dívida: `docs/Padrao_do_projeto.md` estava corrompido (recriado agora); `CpeController` legado já decomposto mas `DeviceService.test.ts` removido — atualizar suites; `notification` module só com service (sem rotas); `csv-import` e `status` são novos e ainda sem OpenAPI completa.

---

## Próximos Passos

Curto (2 sprints): estabilizar working tree (commitar 269 arquivos pendentes), cobertura ≥70% em auth/wifi/cpe, CI lint+build+test+docker, Swagger 100%, staging com GenieACS real.
Médio: export relatórios, dashboard customizável, cache Redis total, health avançado.
Longo: mobile, analytics/ML preditiva, clustering, certificações.

---

**Contato**: dev@acesso.net · **Licença**: propriedade ACESSO.NET, confidencial · **Versão**: 2.1.0
