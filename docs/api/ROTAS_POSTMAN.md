# Rotas API TR-069

> Atualizado em 2026-10-08 — gerado a partir de `Backend/src/app.ts` + `Backend/src/modules/*/*.routes.ts` + `routeConfig` (decorators). Fonte viva: `GET /api-docs.json` e Swagger em `/api-docs`.

**Base URL dev:** `http://localhost:3001`
**Base URL prod (nginx):** `https://app.seudominio.com.br` com frontend same-origin em `/api` (`VITE_API_URL=/api`).

**Auth padrão:** `Authorization: Bearer <accessToken>` **ou** cookie `accessToken`. Mutações exigem `X-XSRF-TOKEN` (CSRF) — `applyRoute` aplica `authMiddleware + csrfMiddleware` por default. Exceções públicas: `GET /health`, `GET /metrics` (opcional `Bearer METRICS_TOKEN`), `POST /api/auth/*`, `POST /api/webhooks/ixc` (header `X-IXC-Webhook-Secret`), `POST /api/automations/hook` (header `X-Webhook-Secret`).

**Rate-limit global:** 300 req / 15 min. Específicos abaixo.

---

## Health / Observabilidade / Docs

### GET /health
```
GET http://localhost:3001/health
```
200 `{status:"ok", timestamp}`.

### GET /metrics
```
GET http://localhost:3001/metrics
Authorization: Bearer <METRICS_TOKEN>   # só se METRICS_TOKEN definido
```
Prometheus (`prom-client`).

### GET /api-docs.json · /api-docs
OpenAPI gerado via `zod-to-openapi`. Use para regenerar clients.

### GET /api/status
```
GET http://localhost:3001/api/status
Authorization: Bearer <token>
```
Status agregado p/ página pública `/status` do frontend.

---

## Autenticação — `/api/auth` (16 rotas, Argon2 + sessões + MFA)

### POST /api/auth/login — 5/15min
```
POST http://localhost:3001/api/auth/login
Content-Type: application/json
{"email":"alec@acesso.net","password":"Mudar123"}
```
200 `{accessToken, refreshToken?, user:{id,name,email,role}}` + cookies assinados (`accessToken` 15min, `refreshToken` 2h/7d com lembre-me).

### POST /api/auth/refresh
Renova com cookie `refreshToken`.
### POST /api/auth/logout · POST /api/auth/logout/global
Logout local / global (invalida `tokenVersion` Redis→Mongo).
### GET /api/auth/me
```
GET http://localhost:3001/api/auth/me
Authorization: Bearer <token>
```
### GET /api/auth/sessions · GET /api/auth/sessions/:id · DELETE /api/auth/sessions/:id
Lista/inspeciona/revoga sessões multi-device.
### POST /api/auth/register · POST /api/auth/register/resend · POST /api/auth/register/confirm
Pré-registro com código e-mail: `{name,email,password}` → `{email,confirmToken}` → confirm `{email,codigo,confirmToken}`.
### POST /api/auth/password/forget · POST /api/auth/password/reset
`{email}` → token e-mail → `{email,token,novaSenha}`.
### DELETE /api/auth/account
`{senha}` remove conta.
### PUT /api/auth/mfa · POST /api/auth/mfa/verify
Ativa TOTP `{ativo:true}` → verifica `{codigo,mfaToken,lembreMe}`.

---

## CPE — `/api/cpes`

### GET /api/cpes
```
GET http://localhost:3001/api/cpes?serialNumber=&model=&firmware=&status=Online&ipAddress=&pppoeUser=&page=1&limit=20
Authorization: Bearer <token>
```
Filtros + paginação (`limit` max 100).

### POST /api/cpes
```
POST http://localhost:3001/api/cpes
{"serialNumber":"ABC123DEF456","modelName":"F670L","ipAddress":"192.168.1.100","pppoeUser":"cliente@teste"}
```
### GET /api/cpes/:id · PUT /api/cpes/:id · DELETE /api/cpes/:id
### POST /api/cpes/:id/reboot · POST /api/cpes/:id/sync
```
POST http://localhost:3001/api/cpes/device-001/reboot
Authorization: Bearer <token>
X-XSRF-TOKEN: <xsrf>
```
202 task GenieACS. Reboot ~10/min.
### POST /api/cpes/schedule
```
POST http://localhost:3001/api/cpes/schedule
{"deviceId":"device-001","action":"reboot","scheduledFor":"2026-10-09T06:00:00Z"}
```
### GET /api/cpes/:id/health · GET /api/cpes/:id/logs
`{status,uptime,cpuUsage,memUsage,latency,packetLoss}` / eventos.
### GET /api/cpes/:id/connected-devices · GET /api/cpes/:id/ports · GET /api/cpes/:id/discovery · GET /api/cpes/:id/location
Hosts, portas, vizinhança, lat/lng.
### POST /api/cpes/:id/diagnostics/ping · POST /api/cpes/:id/diagnostics/traceroute · GET /api/cpes/:id/diagnostics/:type
```
POST http://localhost:3001/api/cpes/device-001/diagnostics/ping
{"target":"8.8.8.8","count":4,"timeout":1000,"dataBlockSize":64}
POST http://localhost:3001/api/cpes/device-001/diagnostics/traceroute
{"target":"8.8.8.8","maxHops":30,"timeout":5000}
```
### POST /api/cpes/custom-rpc · GET /api/cpes/:id/rpc-parameters
```
POST http://localhost:3001/api/cpes/custom-rpc
{"deviceId":"device-001","command":"Device.Reboot()"}
```

---

## WiFi — `/api/cpes/:id/wifi` (BullMQ, 202)

### GET /api/cpes/:id/wifi
### POST /api/cpes/:id/wifi/:band
```
POST http://localhost:3001/api/cpes/device-001/wifi/2.4ghz
{"radioSettings":{"channel":6,"enabled":true},"accessPointSettings":{"ssid":"MinhaRede_2G","password":"senhaNova123","visibility":true}}
```
Bands: `2.4ghz`, `5ghz`. 202 `{jobId,deviceId,status:"accepted"}`. Senha `"********"` = não altera.
### GET /api/cpes/:id/wifi/job/:jobId
`{jobId,status,result,error}` via `job.getState()`.

---

## Monitoramento — `/api/monitoring`

### GET /api/monitoring/summary
200 `{total_devices,online_count,warning_count,offline_count}`.
### GET /api/monitoring/history/:serialNumber?interval=1%20hour
Latência/packet-loss/sinal óptico (TimescaleDB).
### GET /api/monitoring/alerts/active
### GET /api/monitoring/integrations
Saúde GenieACS/IXC.

---

## Auditoria — `/api/audit`

### GET /api/audit?page=1&limit=20
### GET /api/audit/device/:deviceId
Escrita é via EventBus (sem POST público).

---

## Templates — `/api/templates`

`GET /`, `POST / {name,config}`, `PUT /:id`, `DELETE /:id`, `POST /apply {templateId,deviceIds}`.

## Message-Templates — `/api/message-templates`

`GET /`, `POST / {name,type,protocol,payload,language}`, `GET /:id`, `PUT /:id`, `DELETE /:id`.

## Bulk-Actions — `/api/bulk-actions`

### POST /api/bulk-actions
```
POST http://localhost:3001/api/bulk-actions
{"name":"Reboot noturno","action":"reboot","deviceIds":["device-001"],"scheduledFor":"2026-10-09T06:00:00Z"}
```
### GET /api/bulk-actions · DELETE /api/bulk-actions/:id

## CSV Import — `/api/csv-import`

### POST /api/csv-import/preview (multipart, 5MB, auth+CSRF)
```
POST http://localhost:3001/api/csv-import/preview
Authorization: Bearer <token>
X-XSRF-TOKEN: <xsrf>
Content-Type: multipart/form-data
file: <planilha.csv>
```
### POST /api/csv-import/confirm `{jobId|rows}` · GET /api/csv-import/status/:jobId

## Automations (=provisioning) — `/api/automations`

`GET /`, `POST / {name,trigger,action,enabled}`, `PATCH /:id/toggle`, `DELETE /:id`.
### POST /api/automations/hook (sem JWT, com secret)
```
POST http://localhost:3001/api/automations/hook
X-Webhook-Secret: <IXC_WEBHOOK_SECRET>
{"event":"device_offline","deviceId":"device-001"}
```

## Services + Script-Engine — `/api/services`

`GET|POST /definitions`, `GET|PUT|DELETE /definitions/:id`, `GET|POST /instances`, `GET /instances/:id`, `POST /instances/:id/retry`.
### POST /api/services/validate-script — 30/min
```
POST http://localhost:3001/api/services/validate-script
{"language":"javascript","script":"Device.Reboot()"}
```
Limites: 10k chars, 200 linhas, 50 comandos.
### POST /api/services/test-script — 10/min
`{language,script,deviceId}`.

## Usuários — `/api/users`

`GET /`, `POST / {name,email,password,accessLevel}`, `PUT /:id`, `DELETE /:id`, `GET /levels`.

## Settings — `/api/settings`

`GET /`, `POST / {key,value}`, `PUT / {key,value}`, `DELETE / {key}`.

## Firmware — `/api/firmwares` (3/5min upload e bulk)

`GET /`, `POST /upload` (multipart `file` → `uploads/firmwares/`), `POST /bulk-update {firmwareId,deviceIds,scheduleFor}`.

## Backup — `/api/backups`

`GET /device/:deviceId`, `POST /request {deviceId}` (5/min), `POST /mass-backup {deviceIds}`, `GET /download-url/:id`, `POST /restore/:id`.

## Credentials — `/api/credentials`

`GET|POST / {name,username,password,model}`, `GET|PUT|DELETE /:id`.

## Profiles — `/api/profiles`

`GET|POST / {name,config}`, `DELETE /:id`.

## Files — `/api/files`

`GET /`, `POST /` (multipart `file`), `DELETE /:id`.

## Map — `/api/map`

### GET /api/map/cpes
200 `[{id,lat,lng,status,label}]`.

## Webhooks — `/api/webhooks` (30/min)

### POST /api/webhooks/ixc
```
POST http://localhost:3001/api/webhooks/ixc
X-IXC-Webhook-Secret: <IXC_WEBHOOK_SECRET>
{"event":"customer.status_changed","customerId":"12345","newStatus":"active","timestamp":"2026-10-08T10:30:00Z"}
```

---

## Pré-requisitos p/ testar

```bash
pnpm test:up
pnpm --filter Backend dev:test   # :3001 + :3002 + :7557 saudáveis
POST http://localhost:3001/api/auth/login → use Bearer + X-XSRF-TOKEN
```

| Code | Significado |
|---|---|
| 200 | OK |
| 201 | Created |
| 202 | Accepted (BullMQ) |
| 204 | No Content |
| 400 | Zod inválido (`issues`) |
| 401 | sem JWT / secret webhook |
| 403 | sem role / CSRF |
| 404 | não existe / job não achado |
| 429 | rate-limit |
| 500 | erro interno (pino + audit) |
