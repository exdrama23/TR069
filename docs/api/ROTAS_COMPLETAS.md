# Rotas da API TR-069 — inventário completo

> Gerado a partir do código em 2026-12-02 (branch `refactor/alinhamento`, commit `0f0e993`).
> Fonte: `Backend/src/app.ts` + `Backend/src/modules/*/*.routes.ts` + decorators `@Auth/@RequirePermissions/@Validate`.
> Versão legível por máquina: [`ROTAS_COMPLETAS.json`](./ROTAS_COMPLETAS.json).

**Total: 111 rotas** — 12 públicas, 96 autenticadas, 2 com segredo de webhook, 1 com bearer opcional.

## Convenções

- **Base dev:** `http://localhost:3005` (porta vem de `Backend/.env` → `PORT=3005`).
- **Envelope de sucesso:** `{ success: true, data, message }`; criado = `201`; sem corpo = `204`.
- **Envelope paginado:** `{ success: true, data: [], message, meta: { page, limit, total, totalPages } }`.
- **Erro:** `{ success: false, error: { code, message } }` (via `AppError`).
- **Auth:** cookie `accessToken` (httpOnly) ou `Authorization: Bearer <token>`. `/api/auth/login` não devolve token no corpo: usa cookies.
- **CSRF:** toda mutação autenticada por cookie exige header `X-XSRF-TOKEN` igual ao cookie `XSRF-TOKEN`.
- **Rate limit global:** 300 req / 15 min por IP.

## Rotas

### app

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api-docs` | public | — | — |
| `GET` | `/api-docs.json` | public | — | — |
| `GET` | `/health` | public | — | — |
| `GET` | `/metrics` | optional bearer | METRICS_TOKEN | — |

### audit

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/audit` | auth | PERMISSIONS.AUDIT_VIEW | — |
| `GET` | `/api/audit/device/:deviceId` | auth | PERMISSIONS.AUDIT_VIEW | — |

### auth

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `DELETE` | `/api/auth/account` | auth | — | removeAccountSchema |
| `POST` | `/api/auth/login` | public | — | loginSchema |
| `POST` | `/api/auth/logout` | auth | — | — |
| `POST` | `/api/auth/logout/global` | auth | — | — |
| `GET` | `/api/auth/me` | auth | — | — |
| `PUT` | `/api/auth/mfa` | auth | — | updateMfaSchema |
| `POST` | `/api/auth/mfa/verify` | public | — | loginMfaSchema |
| `POST` | `/api/auth/password/forget` | public | — | forgetPasswordSchema |
| `POST` | `/api/auth/password/reset` | public | — | resetPasswordSchema |
| `POST` | `/api/auth/refresh` | public | — | — |
| `POST` | `/api/auth/register` | public | — | registerSchema |
| `POST` | `/api/auth/register/confirm` | public | — | confirmRegisterSchema |
| `POST` | `/api/auth/register/resend` | public | — | resendCodeSchema |
| `GET` | `/api/auth/sessions` | auth | — | — |
| `DELETE` | `/api/auth/sessions/:id` | auth | — | — |
| `GET` | `/api/auth/sessions/:id` | auth | — | — |

### backup

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/backups/device/:deviceId` | auth | PERMISSIONS.BACKUP_VIEW | — |
| `GET` | `/api/backups/download-url/:id` | auth | PERMISSIONS.BACKUP_VIEW | — |
| `POST` | `/api/backups/mass-backup` | auth | PERMISSIONS.BACKUP_MANAGE | massBackupSchema |
| `POST` | `/api/backups/request` | auth | PERMISSIONS.BACKUP_MANAGE | requestBackupSchema |
| `POST` | `/api/backups/restore/:id` | auth | PERMISSIONS.BACKUP_MANAGE | — |

### bulk-action

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/bulk-actions` | auth | PERMISSIONS.BULK_ACTION_VIEW | — |
| `POST` | `/api/bulk-actions` | auth | PERMISSIONS.BULK_ACTION_MANAGE | createBulkActionSchema |
| `DELETE` | `/api/bulk-actions/:id` | auth | PERMISSIONS.BULK_ACTION_MANAGE | — |

### cpe

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/cpes` | auth | PERMISSIONS.CPE_VIEW | — |
| `POST` | `/api/cpes` | auth | PERMISSIONS.CPE_MANAGE | — |
| `DELETE` | `/api/cpes/:id` | auth | PERMISSIONS.CPE_MANAGE | — |
| `GET` | `/api/cpes/:id` | auth | PERMISSIONS.CPE_VIEW | — |
| `PUT` | `/api/cpes/:id` | auth | PERMISSIONS.CPE_MANAGE | — |
| `GET` | `/api/cpes/:id/connected-devices` | auth | PERMISSIONS.CPE_VIEW | — |
| `GET` | `/api/cpes/:id/diagnostics/:type` | auth | PERMISSIONS.CPE_VIEW | — |
| `POST` | `/api/cpes/:id/diagnostics/ping` | auth | PERMISSIONS.CPE_EXECUTE | — |
| `POST` | `/api/cpes/:id/diagnostics/traceroute` | auth | PERMISSIONS.CPE_EXECUTE | — |
| `GET` | `/api/cpes/:id/discovery` | auth | PERMISSIONS.CPE_VIEW | — |
| `GET` | `/api/cpes/:id/health` | auth | PERMISSIONS.CPE_VIEW | — |
| `GET` | `/api/cpes/:id/location` | auth | PERMISSIONS.CPE_VIEW | — |
| `GET` | `/api/cpes/:id/logs` | auth | PERMISSIONS.CPE_VIEW | — |
| `GET` | `/api/cpes/:id/ports` | auth | PERMISSIONS.CPE_VIEW | — |
| `POST` | `/api/cpes/:id/reboot` | auth | PERMISSIONS.CPE_EXECUTE | — |
| `GET` | `/api/cpes/:id/rpc-parameters` | auth | PERMISSIONS.CPE_VIEW | — |
| `POST` | `/api/cpes/:id/sync` | auth | PERMISSIONS.CPE_EXECUTE | — |
| `POST` | `/api/cpes/custom-rpc` | auth | PERMISSIONS.CPE_EXECUTE | — |
| `POST` | `/api/cpes/schedule` | auth | PERMISSIONS.CPE_EXECUTE | — |

### credential

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/credentials` | auth | PERMISSIONS.CREDENTIAL_VIEW | — |
| `POST` | `/api/credentials` | auth | PERMISSIONS.CREDENTIAL_MANAGE | createCredentialSchema |
| `DELETE` | `/api/credentials/:id` | auth | PERMISSIONS.CREDENTIAL_MANAGE | — |
| `GET` | `/api/credentials/:id` | auth | PERMISSIONS.CREDENTIAL_VIEW | — |
| `PUT` | `/api/credentials/:id` | auth | PERMISSIONS.CREDENTIAL_MANAGE | updateCredentialSchema |

### csv-import

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `POST` | `/api/csv-import/confirm` | auth | PERMISSIONS.CSV_IMPORT_MANAGE | confirmCsvImportSchema |
| `POST` | `/api/csv-import/preview` | auth | PERMISSIONS.CSV_IMPORT_MANAGE | multipart file |
| `GET` | `/api/csv-import/status/:jobId` | auth | PERMISSIONS.CSV_IMPORT_VIEW | — |

### file

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/files` | auth | PERMISSIONS.FILE_VIEW | — |
| `POST` | `/api/files` | auth | PERMISSIONS.FILE_MANAGE | createFileSchema |
| `DELETE` | `/api/files/:id` | auth | PERMISSIONS.FILE_MANAGE | — |

### firmware

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/firmwares` | auth | PERMISSIONS.FIRMWARE_VIEW | — |
| `POST` | `/api/firmwares/bulk-update` | auth | PERMISSIONS.FIRMWARE_MANAGE | bulkFirmwareUpdateSchema |
| `POST` | `/api/firmwares/upload` | auth | PERMISSIONS.FIRMWARE_MANAGE | multipart file |

### map

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/map/cpes` | auth | PERMISSIONS.MAP_VIEW | — |

### message-template

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/message-templates` | auth | PERMISSIONS.MESSAGE_TEMPLATE_VIEW | — |
| `POST` | `/api/message-templates` | auth | PERMISSIONS.MESSAGE_TEMPLATE_MANAGE | messageTemplateSchema |
| `DELETE` | `/api/message-templates/:id` | auth | PERMISSIONS.MESSAGE_TEMPLATE_MANAGE | — |
| `GET` | `/api/message-templates/:id` | auth | PERMISSIONS.MESSAGE_TEMPLATE_VIEW | — |
| `PUT` | `/api/message-templates/:id` | auth | PERMISSIONS.MESSAGE_TEMPLATE_MANAGE | updateMessageTemplateSchema |

### monitoring

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/monitoring/alerts/active` | auth | PERMISSIONS.MONITORING_VIEW | — |
| `GET` | `/api/monitoring/history/:serialNumber` | auth | PERMISSIONS.MONITORING_VIEW | — |
| `GET` | `/api/monitoring/integrations` | auth | PERMISSIONS.MONITORING_VIEW | — |
| `GET` | `/api/monitoring/summary` | auth | PERMISSIONS.MONITORING_VIEW | — |

### profile

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/profiles` | auth | PERMISSIONS.PROFILE_VIEW | — |
| `POST` | `/api/profiles` | auth | PERMISSIONS.PROFILE_MANAGE | createProfileSchema |
| `DELETE` | `/api/profiles/:id` | auth | PERMISSIONS.PROFILE_MANAGE | — |

### provisioning

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/automations` | auth | PERMISSIONS.PROVISIONING_VIEW | — |
| `POST` | `/api/automations` | auth | PERMISSIONS.PROVISIONING_MANAGE | presetSchema |
| `DELETE` | `/api/automations/:id` | auth | PERMISSIONS.PROVISIONING_MANAGE | — |
| `PATCH` | `/api/automations/:id/toggle` | auth | PERMISSIONS.PROVISIONING_MANAGE | — |
| `POST` | `/api/automations/hook` | public+secret | header X-WEBHOOK-SECRET | — |

### service

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/services/definitions` | auth | PERMISSIONS.SERVICE_VIEW | — |
| `POST` | `/api/services/definitions` | auth | PERMISSIONS.SERVICE_MANAGE | createDefinitionSchema |
| `DELETE` | `/api/services/definitions/:id` | auth | PERMISSIONS.SERVICE_MANAGE | — |
| `GET` | `/api/services/definitions/:id` | auth | PERMISSIONS.SERVICE_VIEW | — |
| `PUT` | `/api/services/definitions/:id` | auth | PERMISSIONS.SERVICE_MANAGE | updateDefinitionSchema |
| `GET` | `/api/services/instances` | auth | PERMISSIONS.SERVICE_VIEW | — |
| `POST` | `/api/services/instances` | auth | PERMISSIONS.SERVICE_MANAGE | createInstanceSchema |
| `GET` | `/api/services/instances/:id` | auth | PERMISSIONS.SERVICE_VIEW | — |
| `POST` | `/api/services/instances/:id/retry` | auth | PERMISSIONS.SERVICE_EXECUTE | — |
| `POST` | `/api/services/test-script` | auth | PERMISSIONS.SERVICE_EXECUTE | — |
| `POST` | `/api/services/validate-script` | auth | PERMISSIONS.SERVICE_MANAGE | validateScriptSchema |

### settings

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `DELETE` | `/api/settings` | auth | PERMISSIONS.SETTINGS_MANAGE | — |
| `GET` | `/api/settings` | auth | PERMISSIONS.SETTINGS_VIEW | — |
| `POST` | `/api/settings` | auth | PERMISSIONS.SETTINGS_MANAGE | — |
| `PUT` | `/api/settings` | auth | PERMISSIONS.SETTINGS_MANAGE | updateSettingsSchema |

### status

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/status` | public | — | — |

### template

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/templates` | auth | PERMISSIONS.TEMPLATE_VIEW | — |
| `POST` | `/api/templates` | auth | PERMISSIONS.TEMPLATE_MANAGE | createTemplateSchema |
| `DELETE` | `/api/templates/:id` | auth | PERMISSIONS.TEMPLATE_MANAGE | — |
| `PUT` | `/api/templates/:id` | auth | PERMISSIONS.TEMPLATE_MANAGE | updateTemplateSchema |
| `POST` | `/api/templates/apply` | auth | PERMISSIONS.TEMPLATE_MANAGE | applyTemplateSchema |

### user

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/users` | auth | PERMISSIONS.USER_VIEW | — |
| `POST` | `/api/users` | auth | PERMISSIONS.USER_MANAGE | createUserSchema |
| `DELETE` | `/api/users/:id` | auth | PERMISSIONS.USER_MANAGE | — |
| `PUT` | `/api/users/:id` | auth | PERMISSIONS.USER_MANAGE | updateUserSchema |
| `GET` | `/api/users/levels` | auth | PERMISSIONS.USER_VIEW | — |

### webhook

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `POST` | `/api/webhooks/ixc` | public+secret | header X-IXC-WEBHOOK-SECRET | ixcWebhookSchema |

### wifi

| Método | Rota | Auth | Permissão | Validação |
|---|---|---|---|---|
| `GET` | `/api/cpes/:id/wifi` | auth | PERMISSIONS.WIFI_VIEW | — |
| `POST` | `/api/cpes/:id/wifi/:band` | auth | PERMISSIONS.WIFI_MANAGE | WifiRadioSettingsSchema+WifiAccessPointSettingsSchema |
| `GET` | `/api/cpes/:id/wifi/job/:jobId` | auth | PERMISSIONS.WIFI_VIEW | — |

