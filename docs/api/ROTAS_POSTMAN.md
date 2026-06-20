# Rotas API TR-069

**Base URL:** `http://localhost:3001`

---

## Health Check

### GET /health
Verificar se o servidor esta rodando

```
GET http://localhost:3001/health
```

**Response (200):**
```json
{
  "status": "ok",
  "timestamp": "2026-04-29T10:30:45.123Z"
}
```

---

## Autenticacao

### POST /api/auth/login
Realizar login

```
POST http://localhost:3001/api/auth/login
Content-Type: application/json

{
  "email": "alec@acesso.net",
  "password": "Mudar123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "507f1f...",
    "name": "Alec",
    "email": "alec@acesso.net",
    "accessLevel": "Administrador"
  }
}
```

**Rate Limit:** 5 tentativas por 15 minutos

### GET /api/auth/me
Obter dados do usuario logado

```
GET http://localhost:3001/api/auth/me
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "id": "507f1f...",
  "name": "Alec",
  "email": "alec@acesso.net",
  "accessLevel": "Administrador"
}
```

---

## CPE (Customer Premises Equipment)

### GET /api/cpes
Listar todos os CPEs (MongoDB + GenieACS)

```
GET http://localhost:3001/api/cpes
Authorization: Bearer <token>
```

**Query Parameters (filtros):**
- `serialNumber` - Filtrar por numero serial
- `model` - Filtrar por modelo
- `firmware` - Filtrar por versao de firmware
- `status` - Filtrar por status (Online, Offline, Pending)
- `ipAddress` - Filtrar por IP
- `pppoeUser` - Filtrar por usuario PPPoE

### POST /api/cpes
Criar um novo CPE (modo Pending)

```
POST http://localhost:3001/api/cpes
Authorization: Bearer <token>
Content-Type: application/json

{
  "serialNumber": "ABC123DEF456",
  "modelName": "F670L",
  "ipAddress": "192.168.1.100",
  "pppoeUser": "cliente@teste"
}
```

### GET /api/cpes/:id
Obter detalhes de um CPE especifico

```
GET http://localhost:3001/api/cpes/device-001
Authorization: Bearer <token>
```

### PUT /api/cpes/:id
Atualizar dados de um CPE

```
PUT http://localhost:3001/api/cpes/device-001
Authorization: Bearer <token>
Content-Type: application/json

{
  "pppoeUser": "novo@cliente.com"
}
```

### DELETE /api/cpes/:id
Remover um CPE

```
DELETE http://localhost:3001/api/cpes/device-001
Authorization: Bearer <token>
```

### POST /api/cpes/:id/reboot
Reiniciar um CPE remotamente

```
POST http://localhost:3001/api/cpes/device-001/reboot
Authorization: Bearer <token>
```

**Rate Limit:** 10 acoes/minuto

**Response (202):**
```json
{
  "message": "Reboot command sent",
  "status": "success",
  "detail": "Imediato"
}
```

### POST /api/cpes/:id/sync
Forcar sincronizacao de parametros

```
POST http://localhost:3001/api/cpes/device-001/sync
Authorization: Bearer <token>
```

### POST /api/cpes/:id/wifi
Atualizar configuracao WiFi do dispositivo (PATCH - acao rapida)

```
POST http://localhost:3001/api/cpes/device-001/wifi
Authorization: Bearer <token>
Content-Type: application/json

{
  "ssid": "MinhaRede",
  "password": "senha123",
  "channel": 6
}
```

### POST /api/cpes/:id/wifi/password
Alterar apenas a senha WiFi

```
POST http://localhost:3001/api/cpes/device-001/wifi/password
Authorization: Bearer <token>
Content-Type: application/json

{
  "password": "novaSenha123"
}
```

### POST /api/cpes/:id/wifi/channel
Alterar apenas o canal WiFi

```
POST http://localhost:3001/api/cpes/device-001/wifi/channel
Authorization: Bearer <token>
Content-Type: application/json

{
  "channel": 11
}
```

### GET /api/cpes/:id/health
Obter saude do dispositivo (metricas)

```
GET http://localhost:3001/api/cpes/device-001/health
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "status": "Online",
  "uptime": 123456,
  "cpuUsage": 15,
  "memUsage": 30,
  "latency": 12.5,
  "packetLoss": 0.1
}
```

### GET /api/cpes/:id/connected-devices
Listar dispositivos conectados ao CPE

```
GET http://localhost:3001/api/cpes/device-001/connected-devices
Authorization: Bearer <token>
```

### GET /api/cpes/:id/ports
Listar estado das portas do CPE

```
GET http://localhost:3001/api/cpes/device-001/ports
Authorization: Bearer <token>
```

### GET /api/cpes/:id/logs
Obter logs do dispositivo

```
GET http://localhost:3001/api/cpes/device-001/logs
Authorization: Bearer <token>
```

### GET /api/cpes/:id/location
Obter localizacao do dispositivo

```
GET http://localhost:3001/api/cpes/device-001/location
Authorization: Bearer <token>
```

### GET /api/cpes/:id/discovery
Descoberta de dispositivos na rede do CPE

```
GET http://localhost:3001/api/cpes/device-001/discovery
Authorization: Bearer <token>
```

### POST /api/cpes/:id/diagnostics/ping
Executar diagnostico de ping

```
POST http://localhost:3001/api/cpes/device-001/diagnostics/ping
Authorization: Bearer <token>
Content-Type: application/json

{
  "target": "8.8.8.8",
  "count": 4
}
```

**Rate Limit:** 20 diagnosticos/5min

### POST /api/cpes/:id/diagnostics/traceroute
Executar traceroute

```
POST http://localhost:3001/api/cpes/device-001/diagnostics/traceroute
Authorization: Bearer <token>
Content-Type: application/json

{
  "target": "8.8.8.8"
}
```

### GET /api/cpes/:id/diagnostics/:type
Obter resultados de diagnostico

```
GET http://localhost:3001/api/cpes/device-001/diagnostics/ping
Authorization: Bearer <token>
```

### POST /api/cpes/custom-rpc
Executar comando RPC customizado

```
POST http://localhost:3001/api/cpes/custom-rpc
Authorization: Bearer <token>
Content-Type: application/json

{
  "deviceId": "device-001",
  "command": "Device.Reboot()"
}
```

### GET /api/cpes/:id/rpc-parameters
Listar parametros RPC disponiveis

```
GET http://localhost:3001/api/cpes/device-001/rpc-parameters
Authorization: Bearer <token>
```

### POST /api/cpes/schedule
Agendar tarefa em um CPE

```
POST http://localhost:3001/api/cpes/schedule
Authorization: Bearer <token>
Content-Type: application/json

{
  "deviceId": "device-001",
  "action": "reboot",
  "scheduledFor": "2026-04-30T06:00:00Z"
}
```

---

## WiFi Dual-Band (Endpoint Detalhado)

### GET /api/cpes/:id/wifi
Obter configuracoes WiFi do dispositivo

```
GET http://localhost:3001/api/cpes/device-001/wifi
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "radio2g": {
    "channel": 6,
    "enabled": true
  },
  "radio5g": {
    "channel": 36,
    "enabled": true
  },
  "ssid2g": "MinhaRede_2G",
  "ssid5g": "MinhaRede_5G",
  "clients2g": 2,
  "clients5g": 1
}
```

### POST /api/cpes/:id/wifi/:band
Enfileirar configuracao WiFi para uma banda (operacao assincrona)

```
POST http://localhost:3001/api/cpes/device-001/wifi/2.4ghz
Authorization: Bearer <token>
Content-Type: application/json

{
  "radioSettings": {
    "channel": 6,
    "enabled": true
  },
  "accessPointSettings": {
    "ssid": "MinhaRede_2G",
    "password": "senhaNova123",
    "visibility": true
  }
}
```

**Response (202):**
```json
{
  "jobId": "wifi-config-xxx",
  "deviceId": "device-001",
  "status": "accepted",
  "message": "Wi-Fi 2.4ghz configuration update enqueued."
}
```

Bands disponiveis: `2.4ghz`, `5ghz`

### GET /api/cpes/:id/wifi/job/:jobId
Verificar status de um job WiFi

```
GET http://localhost:3001/api/cpes/device-001/wifi/job/wifi-config-xxx
Authorization: Bearer <token>
```

---

## Monitoramento e Metricas

### GET /api/monitoring/summary
Dashboard resumido - total de CPEs online/offline

```
GET http://localhost:3001/api/monitoring/summary
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "total_devices": 25,
  "online_count": 22,
  "warning_count": 2,
  "offline_count": 1
}
```

### GET /api/monitoring/history/:serialNumber
Historico de metricas de um CPE

```
GET http://localhost:3001/api/monitoring/history/ABC123DEF456?interval=1%20hour
Authorization: Bearer <token>
```

**Query Parameters:**
- `interval` (opcional): `1 hour`, `1 day`, etc. (padrao: `1 hour`)

### GET /api/monitoring/alerts/active
Listar alertas ativos

```
GET http://localhost:3001/api/monitoring/alerts/active
Authorization: Bearer <token>
```

### GET /api/monitoring/integrations
Status de saude das integracoes externas

```
GET http://localhost:3001/api/monitoring/integrations
Authorization: Bearer <token>
```

---

## Auditoria

### GET /api/audit
Listar logs de auditoria

```
GET http://localhost:3001/api/audit
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "deviceId": "device-001",
    "serialNumber": "ABC123DEF456",
    "action": "reboot",
    "details": "Manual reboot executed",
    "user": "admin@tr069.com.br",
    "timestamp": "2026-04-29T10:25:30Z"
  }
]
```

### GET /api/audit/device/:deviceId
Listar logs de auditoria de um CPE especifico

```
GET http://localhost:3001/api/audit/device/device-001
Authorization: Bearer <token>
```

---

## Templates de CPE

### GET /api/templates
Listar templates de configuracao

```
GET http://localhost:3001/api/templates
Authorization: Bearer <token>
```

### POST /api/templates
Criar template de configuracao

```
POST http://localhost:3001/api/templates
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Template VoIP",
  "config": { "param": "value" }
}
```

### PUT /api/templates/:id
Atualizar template

```
PUT http://localhost:3001/api/templates/507f1f77bcf86cd799439013
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Template VoIP v2",
  "config": { "param": "new-value" }
}
```

### DELETE /api/templates/:id
Remover template

```
DELETE http://localhost:3001/api/templates/507f1f77bcf86cd799439013
Authorization: Bearer <token>
```

### POST /api/templates/apply
Aplicar template em dispositivos (bulk)

```
POST http://localhost:3001/api/templates/apply
Authorization: Bearer <token>
Content-Type: application/json

{
  "templateId": "507f1f77bcf86cd799439013",
  "deviceIds": ["device-001", "device-002"]
}
```

---

## Templates de Mensagem

### GET /api/message-templates
Listar templates de mensagem

```
GET http://localhost:3001/api/message-templates
Authorization: Bearer <token>
```

### POST /api/message-templates
Criar template de mensagem

```
POST http://localhost:3001/api/message-templates
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Alerta Offline",
  "type": "SMS",
  "protocol": "CWMP",
  "payload": "O CPE {{serialNumber}} esta offline",
  "language": "javascript"
}
```

### GET /api/message-templates/:id
Obter template por ID

```
GET http://localhost:3001/api/message-templates/507f1f77bcf86cd799439013
Authorization: Bearer <token>
```

### PUT /api/message-templates/:id
Atualizar template de mensagem

```
PUT http://localhost:3001/api/message-templates/507f1f77bcf86cd799439013
Authorization: Bearer <token>
```

### DELETE /api/message-templates/:id
Remover template de mensagem

```
DELETE http://localhost:3001/api/message-templates/507f1f77bcf86cd799439013
Authorization: Bearer <token>
```

---

## Acoes em Lote (Bulk Actions)

### POST /api/bulk-actions
Criar acao em lote

```
POST http://localhost:3001/api/bulk-actions
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Reboot manutencao noturna",
  "action": "reboot",
  "deviceIds": ["device-001", "device-002", "device-003"],
  "scheduledFor": "2026-04-30T06:00:00Z",
  "status": "pending"
}
```

### GET /api/bulk-actions
Listar todas as acoes em lote

```
GET http://localhost:3001/api/bulk-actions
Authorization: Bearer <token>
```

### DELETE /api/bulk-actions/:id
Cancelar acao em lote

```
DELETE http://localhost:3001/api/bulk-actions/507f1f77bcf86cd799439014
Authorization: Bearer <token>
```

---

## Automacoes

### GET /api/automations
Listar automacoes

```
GET http://localhost:3001/api/automations
Authorization: Bearer <token>
```

### POST /api/automations
Criar automacao

```
POST http://localhost:3001/api/automations
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Auto Reboot Offline",
  "trigger": "device_offline",
  "action": "reboot",
  "enabled": true
}
```

### PATCH /api/automations/:id/toggle
Ativar/desativar automacao

```
PATCH http://localhost:3001/api/automations/507f1f77bcf86cd799439015/toggle
Authorization: Bearer <token>
```

### POST /api/automations/hook
Webhook publico para GenieACS (sem auth)

```
POST http://localhost:3001/api/automations/hook
Content-Type: application/json

{
  "event": "device_offline",
  "deviceId": "device-001"
}
```

---

## Servicos

### Definitions

#### GET /api/services/definitions
Listar definicoes de servico

```
GET http://localhost:3001/api/services/definitions
Authorization: Bearer <token>
```

#### POST /api/services/definitions
Criar definicao de servico

```
POST http://localhost:3001/api/services/definitions
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Internet 300MB",
  "type": "internet",
  "parameters": { "speed": 300 }
}
```

#### GET /api/services/definitions/:id
Obter definicao por ID

```
GET http://localhost:3001/api/services/definitions/507f1f77bcf86cd799439016
Authorization: Bearer <token>
```

#### PUT /api/services/definitions/:id
Atualizar definicao

```
PUT http://localhost:3001/api/services/definitions/507f1f77bcf86cd799439016
Authorization: Bearer <token>
```

#### DELETE /api/services/definitions/:id
Remover definicao

```
DELETE http://localhost:3001/api/services/definitions/507f1f77bcf86cd799439016
Authorization: Bearer <token>
```

### Instances

#### GET /api/services/instances
Listar instancias de servico

```
GET http://localhost:3001/api/services/instances
Authorization: Bearer <token>
```

#### POST /api/services/instances
Criar instancia de servico

```
POST http://localhost:3001/api/services/instances
Authorization: Bearer <token>
Content-Type: application/json

{
  "definitionId": "507f1f77bcf86cd799439016",
  "deviceId": "device-001",
  "status": "active"
}
```

#### GET /api/services/instances/:id
Obter instancia por ID

```
GET http://localhost:3001/api/services/instances/507f1f77bcf86cd799439017
Authorization: Bearer <token>
```

#### POST /api/services/instances/:id/retry
Re-tentar execucao de instancia

```
POST http://localhost:3001/api/services/instances/507f1f77bcf86cd799439017/retry
Authorization: Bearer <token>
```

### Scripts

#### POST /api/services/validate-script
Validar script (sem executar)

```
POST http://localhost:3001/api/services/validate-script
Authorization: Bearer <token>
Content-Type: application/json

{
  "language": "javascript",
  "script": "console.log('teste')"
}
```

**Rate Limit:** 30 validacoes/minuto

#### POST /api/services/test-script
Testar script em dispositivo

```
POST http://localhost:3001/api/services/test-script
Authorization: Bearer <token>
Content-Type: application/json

{
  "language": "javascript",
  "script": "Device.Reboot()",
  "deviceId": "device-001"
}
```

**Rate Limit:** 10 execucoes/minuto

---

## Usuarios

### GET /api/users
Listar usuarios

```
GET http://localhost:3001/api/users
Authorization: Bearer <token>
```

### POST /api/users
Criar usuario

```
POST http://localhost:3001/api/users
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Joao Silva",
  "email": "joao@provedor.com",
  "password": "Senha123",
  "accessLevel": "tec"
}
```

### PUT /api/users/:id
Atualizar usuario

```
PUT http://localhost:3001/api/users/507f1f77bcf86cd799439018
Authorization: Bearer <token>
```

### DELETE /api/users/:id
Remover usuario

```
DELETE http://localhost:3001/api/users/507f1f77bcf86cd799439018
Authorization: Bearer <token>
```

### GET /api/users/levels
Listar niveis de acesso disponiveis

```
GET http://localhost:3001/api/users/levels
Authorization: Bearer <token>
```

---

## Configuracoes

### GET /api/settings
Obter configuracoes do sistema

```
GET http://localhost:3001/api/settings
Authorization: Bearer <token>
```

### POST /api/settings
Criar configuracao

```
POST http://localhost:3001/api/settings
Authorization: Bearer <token>
Content-Type: application/json

{
  "key": "genieacs_url",
  "value": "http://localhost:7557"
}
```

### PUT /api/settings
Atualizar configuracao

```
PUT http://localhost:3001/api/settings
Authorization: Bearer <token>
Content-Type: application/json

{
  "key": "genieacs_url",
  "value": "http://genieacs:7557"
}
```

### DELETE /api/settings
Remover configuracao

```
DELETE http://localhost:3001/api/settings
Authorization: Bearer <token>
Content-Type: application/json

{
  "key": "genieacs_url"
}
```

---

## Firmware

### GET /api/firmwares
Listar firmwares disponiveis

```
GET http://localhost:3001/api/firmwares
Authorization: Bearer <token>
```

### POST /api/firmwares/upload
Upload de arquivo de firmware (multipart)

```
POST http://localhost:3001/api/firmwares/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <arquivo.bin>
```

**Rate Limit:** 3 uploads/5min

### POST /api/firmwares/bulk-update
Atualizar firmware em lote

```
POST http://localhost:3001/api/firmwares/bulk-update
Authorization: Bearer <token>
Content-Type: application/json

{
  "firmwareId": "507f1f77bcf86cd799439019",
  "deviceIds": ["device-001", "device-002", "device-003"],
  "scheduleFor": "2026-05-01T02:00:00Z"
}
```

---

## Backup

### GET /api/backups/device/:deviceId
Listar backups de um dispositivo

```
GET http://localhost:3001/api/backups/device/device-001
Authorization: Bearer <token>
```

### POST /api/backups/request
Solicitar backup de um dispositivo

```
POST http://localhost:3001/api/backups/request
Authorization: Bearer <token>
Content-Type: application/json

{
  "deviceId": "device-001"
}
```

**Rate Limit:** 5 backups/minuto

### POST /api/backups/mass-backup
Backup em massa de dispositivos

```
POST http://localhost:3001/api/backups/mass-backup
Authorization: Bearer <token>
Content-Type: application/json

{
  "deviceIds": ["device-001", "device-002", "device-003"]
}
```

### GET /api/backups/download-url/:id
Obter URL de download do backup

```
GET http://localhost:3001/api/backups/download-url/507f1f77bcf86cd799439020
Authorization: Bearer <token>
```

### POST /api/backups/restore/:id
Restaurar backup em dispositivo

```
POST http://localhost:3001/api/backups/restore/507f1f77bcf86cd799439020
Authorization: Bearer <token>
```

---

## Credenciais

### GET /api/credentials
Listar credenciais

```
GET http://localhost:3001/api/credentials
Authorization: Bearer <token>
```

### POST /api/credentials
Criar credencial

```
POST http://localhost:3001/api/credentials
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Credencial ZTE F670L",
  "username": "admin",
  "password": "admin123",
  "model": "F670L"
}
```

### GET /api/credentials/:id
Obter credencial por ID

```
GET http://localhost:3001/api/credentials/507f1f77bcf86cd799439021
Authorization: Bearer <token>
```

### PUT /api/credentials/:id
Atualizar credencial

```
PUT http://localhost:3001/api/credentials/507f1f77bcf86cd799439021
Authorization: Bearer <token>
```

### DELETE /api/credentials/:id
Remover credencial

```
DELETE http://localhost:3001/api/credentials/507f1f77bcf86cd799439021
Authorization: Bearer <token>
```

---

## Arquivos

### GET /api/files
Listar arquivos

```
GET http://localhost:3001/api/files
Authorization: Bearer <token>
```

### POST /api/files
Upload de arquivo

```
POST http://localhost:3001/api/files
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <arquivo>
```

### DELETE /api/files/:id
Remover arquivo

```
DELETE http://localhost:3001/api/files/507f1f77bcf86cd799439022
Authorization: Bearer <token>
```

---

## Perfis (Profiles)

### GET /api/profiles
Listar perfis

```
GET http://localhost:3001/api/profiles
Authorization: Bearer <token>
```

### POST /api/profiles
Criar perfil

```
POST http://localhost:3001/api/profiles
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Perfil Residencial",
  "config": { "wifi": { "ssid": "Default" } }
}
```

### DELETE /api/profiles/:id
Remover perfil

```
DELETE http://localhost:3001/api/profiles/507f1f77bcf86cd799439023
Authorization: Bearer <token>
```

---

## Mapa

### GET /api/map/cpes
Obter localizacoes dos CPEs para o mapa

```
GET http://localhost:3001/api/map/cpes
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": "device-001",
    "lat": -23.5505,
    "lng": -46.6333,
    "status": "Online",
    "label": "CPE-001"
  }
]
```

---

## Webhooks

### POST /api/webhooks/ixc
Receber notificacoes do IXC (sistema envia para ca)

```
POST http://localhost:3001/api/webhooks/ixc
Content-Type: application/json

{
  "event": "customer.status_changed",
  "customerId": "12345",
  "newStatus": "active",
  "timestamp": "2026-04-29T10:30:00Z"
}
```

**Header opcional:** `X-IXC-Webhook-Secret: <secret>`

**Rate Limit:** 30 requisicoes/minuto

---

## Pre-requisitos para Testar

```bash
# 1. Subir os servicos Docker (MongoDB, Redis, TimescaleDB, Stubs)
cd Backend
pnpm test:env:up

# 2. Iniciar Backend
pnpm run dev

# 3. Fazer login para obter token JWT
POST http://localhost:3001/api/auth/login

# 4. Usar o token no header Authorization: Bearer <token>
```

**Dica:** Se receber `connect ECONNREFUSED`, o Backend nao esta rodando. Execute `pnpm run dev` primeiro.

---

## Status Codes Esperados

| Code | Significado |
|---|---|
| 200 | OK - Requisicao bem-sucedida |
| 201 | Created - Recurso criado |
| 202 | Accepted - Requisicao aceita (processamento assincrono) |
| 204 | No Content - Removido com sucesso |
| 400 | Bad Request - Dados invalidos |
| 401 | Unauthorized - Token ausente ou invalido |
| 404 | Not Found - Recurso nao existe |
| 429 | Too Many Requests - Rate limit excedido |
| 500 | Internal Server Error - Erro no servidor |
