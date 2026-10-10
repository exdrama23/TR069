# Requirements: Sistema de Gerenciamento TR-069

> Atualizado em 2026-10-08 — fonte da verdade: `Backend/src/config/env.config.ts`, `Backend/src/app.ts`, `Backend/src/modules/*/*.routes.ts`, `Backend/src/core/middleware/applyRoute.ts`.

## Requisitos Funcionais

### Gerenciamento de Dispositivos (CPEs) — `/api/cpes`
- Listar CPEs (Mongo + GenieACS), filtros: serialNumber, model, firmware, status, ipAddress, pppoeUser, mac.
- Detalhe `GET /:id`, criar pending `POST /`, update `PUT /:id`, delete `DELETE /:id`.
- Comandos: `POST /:id/reboot`, `POST /:id/sync`, `POST /schedule` (agendamento).
- Saúde `GET /:id/health`, logs `GET /:id/logs`, conectados `GET /:id/connected-devices`, portas `GET /:id/ports`, descoberta `GET /:id/discovery`, localização `GET /:id/location`.
- Diagnóstico: `POST /:id/diagnostics/ping|traceroute`, `GET /:id/diagnostics/:type`.
- RPC: `POST /custom-rpc`, `GET /:id/rpc-parameters`.
- Métricas de performance e histórico via `monitoring` (TimescaleDB).

### WiFi — `/api/cpes/:id/wifi` (mesmo prefixo, `wifiRoutes`)
- Ler `GET /:id/wifi` (Strategy TR-181/TR-098 detecta sozinho).
- Configurar `POST /:id/wifi/:band` (`2.4ghz|5ghz`, body `{radioSettings, accessPointSettings}`) → 202 `{jobId}` BullMQ.
- Status `GET /:id/wifi/job/:jobId`. Troca de senha sem expor atual (`********` ignorado).

### Firmware — `/api/firmwares`
- `GET /`, `POST /upload` (multipart `file`, disco `uploads/firmwares/`, 3/5min), `POST /bulk-update` (`firmwareId`, `deviceIds`, `scheduleFor`).

### Backup — `/api/backups`
- `GET /device/:deviceId`, `POST /request` (5/min), `POST /mass-backup`, `GET /download-url/:id`, `POST /restore/:id`. Rotação por task.

### Bulk Actions — `/api/bulk-actions` + CSV — `/api/csv-import`
- Bulk: `POST /` (`name, action, deviceIds, scheduledFor`), `GET /`, `DELETE /:id` + scheduler/cron worker.
- CSV: `POST /preview` (multer memória 5MB + auth + CSRF), `POST /confirm`, `GET /status/:jobId`.

### Provisionamento / Automations — `/api/automations`
- `GET /`, `POST /`, `PATCH /:id/toggle`, `DELETE /:id`, `POST /hook` (hook ACS sem JWT, header `X-Webhook-Secret` ou `Authorization` = `IXC_WEBHOOK_SECRET`).

### Auth — `/api/auth` (16 rotas)
- `POST /login` (5/15min), `POST /refresh`, `POST /logout`, `POST /logout/global`, `GET /me`, `GET /sessions`, `GET /sessions/:id`, `DELETE /sessions/:id`, `POST /register|/register/resend|/register/confirm` (código e-mail), `POST /password/forget|/password/reset`, `DELETE /account`, `PUT /mfa`, `POST /mfa/verify`.

### Usuários — `/api/users`
- `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `GET /levels`. RBAC por `role` via `enforceRoles`.

### Auditoria — `/api/audit`
- `GET /` (paginado), `GET /device/:deviceId`. Escrita via EventBus (`audit.subscriber`), não via POST público.

### Monitoramento — `/api/monitoring`
- `GET /summary`, `GET /history/:serialNumber?interval=`, `GET /alerts/active`, `GET /integrations` (saúde GenieACS/IXC).

### Templates / Message-Templates / Services / Settings / Files / Map / Credentials / Profiles
- Templates: `GET|POST /`, `PUT|DELETE /:id`, `POST /apply` (bulk).
- Message-templates: `GET|POST /`, `GET|PUT|DELETE /:id`.
- Services: `GET|POST /definitions`, `GET|PUT|DELETE /definitions/:id`, `GET|POST /instances`, `GET /instances/:id`, `POST /instances/:id/retry`, `POST /validate-script` (30/min), `POST /test-script` (10/min). Script-engine JS/Py/Go com whitelist.
- Settings: `GET|POST|PUT|DELETE /` por `key`.
- Files: `GET|POST /`, `DELETE /:id`.
- Map: `GET /cpes` (lat/lng/status).
- Credentials: `GET|POST /`, `GET|PUT|DELETE /:id`.
- Profiles: `GET|POST /`, `DELETE /:id`.
- Status: `GET /api/status` (página pública `/status`).
- Webhooks: `POST /api/webhooks/ixc` (header `X-IXC-Webhook-Secret`, 30/min).
- Observabilidade: `GET /health`, `GET /metrics` (opcional `Bearer METRICS_TOKEN`), `GET /api-docs`, `GET /api-docs.json`.

### Integrações
- **GenieACS NBI**: `GENIEACS_URL` (+ `GENIEACS_USER/PASS`), adapter com CircuitBreaker (5 falhas/30s) + retry+jitter.
- **IXC**: `IXC_URL/TOKEN/WEBHOOK_SECRET`, paginação automática, webhooks validados.

## Requisitos Não-Funcionais

### Segurança
- Separação Backend/Frontend (prod same-origin `/api` via nginx; dev CORS `CORS_ORIGIN`).
- Argon2 (não bcrypt — docs antigas desatualizadas), JWT HS256 + refresh rotativo em cookie assinado, `tokenVersion` para revogação global, MFA, sessões revogáveis.
- Helmet, `express.json({limit:"1mb"})`, CSRF `X-XSRF-TOKEN` em mutações (default em `applyRoute`), rate-limit global 300/15min + específicos por rota, validação Zod (400 com `issues`), `SHA256_KEY/COOKIES_KEY ≥32`.

### Performance
- Redis cache (CPE), BullMQ 8 workers (`wifi, firmware, template, bulk-action, backup, scheduler, service, monitoring`), React Query cache + Socket.io, índices Mongo, Timescale para séries.

### Confiabilidade
- Retry BullMQ + backoff, CircuitBreaker GenieACS, fallback agendado se connection-request falhar, healthchecks Docker (mongo/redis/timescale/backend), `errorHandler` global, graceful shutdown SIGTERM/SIGINT, `test:full` com `wait-on`.

### Observabilidade
- Pino estruturado, audit Mongo, métricas Timescale + Prometheus `/metrics`, Socket.io real-time, Swagger OpenAPI.

### Manutenibilidade
- TypeScript estrito, Zod, monorepo pnpm, `applyRoute` como contrato (auth+csrf default), cada módulo com `controller/service/repository/model/routes/module/openapi/dto`, Jest + Vitest, ESLint zero-erro.
