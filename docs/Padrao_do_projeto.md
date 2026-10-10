# Padrões de Projeto e Arquitetura do Sistema TR-069

> Atualizado em 2026-10-08 — reflete o código real em `Backend/src/` (Express 5 + TypeScript + tsyringe) e `frontend/src/`.

Este documento descreve as decisões arquiteturais e os padrões de projeto adotados no **Backend do Sistema de Gestão TR-069**. O sistema foi desenhado para suportar alto volume (meta 16.000+ CPEs), escalabilidade via filas e integração resiliente com o ACS (GenieACS NBI) e ERP (IXC).

---

## 1. Arquitetura Base: Modular Clean Architecture

Screaming Architecture: fatiado por **domínio de negócio**, não por camada técnica.

```text
Backend/src/
├── app.ts                  # createApp() — Express sem side-effect (testável)
├── server.ts               # bootstrap HTTP + graceful shutdown
├── index.ts                # entry: conecta DBs → app → workers → listen
├── workers.ts              # registerWorkers() — importa workers BullMQ
├── seed.ts
├── config/
│   └── env.config.ts       # Zod: validação rígida, process.exit(1) se inválido
├── core/                   # transversal
│   ├── di/                 # container tsyringe, base.repository, register.ts
│   ├── middleware/         # applyRoute, auth, csrf, validate, errorHandler, routeConfig
│   ├── events/             # EventBus in-memory + domain-events + subscribers
│   ├── logger/             # pino
│   ├── sockets/            # socket.io
│   ├── utils/              # errorClasses, response, query, crypto, cookie
│   └── config/openapi/     # zod-to-openapi + registry + /api-docs
├── infra/                  # mundo externo
│   ├── database/           # mongoose connection + migrations
│   ├── redis/              # ioredis config + service (senha + TLS opcional)
│   ├── cache/              # cpe-cache (Redis)
│   ├── queues/             # registry de filas BullMQ
│   ├── resilience/         # CircuitBreaker + retry exponencial + jitter
│   └── metrics/            # prom-client registry + metricsMiddleware
├── integrations/
│   ├── genieacs/           # genieacs.service + genie-nbi.adapter + genie-task.factory
│   └── ixc/                # ixc.service (paginação automática + webhook)
├── modules/                # 22 domínios (cada um: controller, service, repository,
│   │                        # model, routes, module, openapi, dto/schema)
│   ├── auth/               # login, refresh, sessions, register com código, MFA, Argon2
│   ├── cpe/                # query/command split, rpc, diagnostic, discovery, location, mapper
│   ├── wifi/               # strategies TR-181/TR-098 + builder + adapter + queue
│   ├── monitoring/         # TimescaleDB, summary/history/alerts, worker
│   ├── provisioning/       # presets/automations + hook ACS (X-Webhook-Secret)
│   ├── bulk-action/        # lote + scheduler (cron) + worker
│   ├── firmware/           # upload multer + bulk-update + worker
│   ├── backup/             # request/mass/restore/download-url + worker
│   ├── template/           # templates + applyBulk + worker
│   ├── service/            # definitions/instances + script-engine (js/py/go) + worker
│   ├── webhook/            # POST /ixc com secret + rate-limit 30/min
│   ├── audit/              # EventBus subscriber → Mongo
│   ├── user/ credential/ profile/ settings/ file/ map/ message-template/
│   ├── csv-import/         # preview (multer memory 5MB) / confirm / status/:jobId
│   └── status/             # GET / — status público p/ frontend
├── shared/
└── tasks/                  # bulkActionScheduler, monitoringSchedule
```

**Montagem real (`app.ts`):**

```ts
/api/cpes        → cpeRoutes + wifiRoutes
/api/csv-import  → csvImportRoutes
/api/status      → statusRoutes
/api/webhooks    → webhookRoutes      // POST /ixc
/api/audit, /api/monitoring, /api/bulk-actions, /api/templates,
/api/map, /api/automations (=provisioningRoutes), /api/credentials,
/api/profiles, /api/files, /api/users, /api/services, /api/settings,
/api/auth, /api/message-templates, /api/firmwares, /api/backups
/health, /metrics (Bearer METRICS_TOKEN opcional), /api-docs, /api-docs.json
```

**Vantagem:** acoplamento só dentro do módulo. Refatorar `wifi` não quebra `cpe` ou `auth`.

---

## 2. Design Patterns Implementados

### 2.1. Injeção de Dependências (DI) e Inversão de Controle (IoC)
**Onde:** tudo, via `tsyringe` (`core/di/container.ts`, `register.ts`).
**Como:** construtor declara dependência, container injeta singleton. `AuthService` é fachada estática que resolve `AuthSessionService`, `AuthRegistrationService`, `AuthPasswordService`, `AuthMfaService`.
```ts
@injectable()
export class WifiConfigService {
  constructor(
    @inject(WifiGenieAdapter) private adapter: WifiGenieAdapter,
    @inject(WifiStrategyFactory) private strategyFactory: WifiStrategyFactory
  ) {}
}
```
**Benefício:** testabilidade (mock no Jest) e ciclo de vida único sem `new` espalhado.

### 2.2. Strategy Pattern
**Onde:** `modules/wifi/strategies/` — `wifi.strategy.ts` + `wifi-strategy.factory.ts`.
**Como:** `factory.detect(device)` escolhe `TR181Strategy` ou `TR098Strategy`. `parseDevice()` e construção de paths divergem por padrão. `isTr181Device()` decide.
**Benefício:** operador chama `configureRadio()` sem saber se o CPE é legado ou novo.

### 2.3. Builder Pattern
**Onde:** `modules/wifi/builders/wifi-parameter.builder.ts` — `buildWifiParameters({radioSettings?, accessPointSettings?, isTr181})`.
**Como:** monta lista de `{name, value, type}` GenieACS a partir de DTOs validados por Zod, filtrando `KeyPassphrase/Security` no `changePassword()`.
**Benefício:** regra TR-181/TR-098 centralizada, testável sem rede.

### 2.4. Adapter Pattern
**Onde:** `WifiGenieAdapter`, `CpeGenieAdapter`, `genie-nbi.adapter.ts`, `ixc.service.ts`.
**Como:** traduzem `fetchRawDevice/setParameters/fetchTask` para REST NBI do GenieACS. Todo axios passa por CircuitBreaker + retry.
**Benefício:** trocar mock (`tests/test-stubs/genieacs-mock.ts`) por produção sem tocar em service.

### 2.5. Factory Pattern
**Onde:** `genie-task.factory.ts`, `WifiStrategyFactory`, `tests/factories/genieacs.factory.ts`.
**Como:** cria tasks GenieACS (`reboot`, `setParameterValues`, `refreshObject`) e estratégias Wi-Fi a partir do raw device.
**Benefício:** criação consistente de payloads CWMP.

### 2.6. Repository Pattern
**Onde:** `*.repository.ts` + `core/di/base.repository.ts` (Mongoose).
**Como:** controllers/services nunca chamam `Model` direto fora do repository. Ex.: `audit.repository`, `cpe.repository`, `service-definition.repository`.
**Benefício:** troca de persistência e mock isolado.

### 2.7. Facade + CQRS leve (leitura/escrita separadas)
**Onde:** `modules/cpe/services/` — `cpe-query.service.ts` (leituras, cache Redis) vs `cpe-command.service.ts` (escritas, filas) + `rpc.service.ts`. `modules/auth/auth.service.ts` como fachada estática.
**Como:** refactor dedicou `DeviceService` antigo em query/command. `diagnostic.service`, `discovery.service`, `location.service`, `cpe-device.service` com responsabilidade única.
**Benefício:** evita `CpeController` god-class (problema antigo de 1248 linhas, hoje decomposto).

### 2.8. EventBus / Observer (auditoria desacoplada)
**Onde:** `core/events/event-bus.ts` + `subscribers/audit.subscriber.ts`, `socket.subscriber.ts`.
**Como:** `eventBus.publish(createDomainEvent(type, aggregateId, payload))`. Handlers executam sequencialmente, erro isolado com `logger.error` sem interromper os demais. Pronto para migrar para Outbox/BullMQ (evento é serializável).
**Benefício:** ação de negócio não espera auditoria nem socket.

### 2.9. Circuit Breaker + Retry (resiliência)
**Onde:** `infra/resilience/circuit-breaker.ts` (CLOSED/OPEN/HALF_OPEN, `GenieCircuitBreaker` 5 falhas/30s/3 half-open) + `retry.ts` (exponencial + jitter).
**Como:** `genie-nbi.adapter.ts` encapsula **todo** axios. Falha consecutiva abre o circuito, rejeita rápido (`CircuitBreakerOpenError`) e protege GenieACS de thundering herd.
**Benefício:** 16k CPEs não derrubam o ACS em pico de bulk-action.

### 2.10. Queue / Worker (BullMQ + Redis)
**Onde:** `workers.ts` registra 8 workers: `wifi, firmware, template, bulk-action, backup, scheduler, service, monitoring`. Filas em `*/queues/*.queue.ts`.
**Como:** rota responde `202 accepted {jobId}` e worker processa com retry. `GET /:id/wifi/job/:jobId` consulta `job.getState()`.
**Benefício:** CWMP lento não bloqueia HTTP; agendamento (`scheduledFor`, cron em `tasks/`) é durável no Redis AOF.

### 2.11. Middleware Pipeline declarativo (`applyRoute`)
**Onde:** `core/middleware/applyRoute.ts` + `routeConfig.ts` (decorators `@Validate`, `@Auth`, `@RateLimit`).
**Como:** por padrão toda rota `applyRoute` exige `authMiddleware + csrfMiddleware`; adiciona `enforceRoles`, `validate(schema)`, `rateLimit` conforme config. Rotas multipart (`csv-import/preview`, `firmware/upload`) usam `authMiddleware` manual + multer.
**Benefício:** segurança não depende de lembrar de colocar middleware — é default.

---

## 3. Segurança e Observabilidade (transversais)

- **Auth:** Argon2 (hash), JWT HS256 curto + refresh rotativo em cookie assinado (`COOKIES_KEY`), `tokenVersion` Redis→Mongo para logout global, MFA TOTP (`auth-mfa.service`), `pre-create-usuario`, `request-reset-password`, sessões multi-device listáveis/revogáveis.
- **HTTP:** `helmet`, CORS whitelist por `CORS_ORIGIN`, `express.json({limit:"1mb"})`, rate-limit global 300/15min + específicos (login 5/15min, reboot 10/min, diag 20/5min, firmware upload 3/5min, webhook 30/min), CSRF `X-XSRF-TOKEN`.
- **Logs/métricas:** `pino`, `metricsMiddleware` + `prom-client` em `GET /metrics` (opcional `Bearer METRICS_TOKEN`), `GET /health`, Swagger em `/api-docs` via `zod-to-openapi`, Socket.io para NOC real-time.
- **Validação:** Zod em `env.config.ts` (fail-fast), DTOs por módulo (`dto/` + `schemas/`), `validate.ts` retorna 400 com `issues`.

## 4. Persistência

| Uso | Tecnologia |
|---|---|
| Usuários, sessões, audit, templates, firmwares-meta, backups-meta, services, credentials, profiles | MongoDB 7 + Mongoose |
| Latência, packet loss, sinal óptico, tráfego, history | TimescaleDB (PostgreSQL 15) via `pg` |
| Cache CPE, `tokenVersion`, BullMQ, rate-limit | Redis 7 (senha + TLS opcional `REDIS_TLS`) |

---

*Se adicionar um módulo novo, siga o contrato: `*.module.ts` (registro DI) + `*.routes.ts` (só `applyRoute`) + `*.controller.ts` (fino) + `services/` + `*.repository.ts` + `dto/*.schema.ts` (Zod) + `*.openapi.ts`.*
