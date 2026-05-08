# Rotas API TR069 - Postman

**Base URL:** `http://localhost:3001`

---

## Health Check

### GET /health
Verificar se o servidor está rodando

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

## CPE (Customer Premises Equipment) - Roteadores/Modems

### GET /api/cpes
Listar todos os CPEs conectados ao GenieACS

```
GET http://localhost:3001/api/cpes
```

**Response (200):**
```json
[
  {
    "id": "device-001",
    "serialNumber": "ABC123DEF456",
    "modelName": "F670L",
    "softwareVersion": "V2.0.10",
    "status": "Online",
    "uptime": 1000,
    "lastInform": "2026-04-29T10:25:00Z",
    "opticalSignal": -18.5,
    "ipAddress": "192.168.1.100",
    "pppoeUser": "cliente@teste",
    "macAddress": "00:11:22:33:44:55",
    "cpuUsage": 12,
    "memUsage": 25,
    "latency": 15.5,
    "packetLoss": 0.2,
    "trafficRx": 1024000,
    "trafficTx": 512000,
    "wifi24": {
      "ssid": "Teste_2G",
      "channel": 6,
      "clients": 2,
      "enabled": true
    },
    "wifi5": {
      "ssid": "Teste_5G",
      "channel": 36,
      "clients": 1,
      "enabled": true
    }
  }
]
```

---

### GET /api/cpes/:id
Obter detalhes de um CPE específico

```
GET http://localhost:3001/api/cpes/device-001
```

**Response (200):** Mesmo formato acima

**Response (404):**
```json
{
  "error": "Device not found"
}
```

---

### POST /api/cpes/reboot
Fazer reboot remoto de um CPE via TR069

```
POST http://localhost:3001/api/cpes/reboot
Content-Type: application/json

{
  "deviceId": "device-001",
  "serialNumber": "ABC123DEF456"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Reboot command sent"
}
```

---

## Monitoramento e Métricas

### GET /api/monitoring/summary
Dashboard resumido - total de CPEs online/offline

```
GET http://localhost:3001/api/monitoring/summary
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

---

### GET /api/monitoring/history/:serialNumber
Histórico de métricas de um CPE (últimas 24h)

```
GET http://localhost:3001/api/monitoring/history/ABC123DEF456?interval=1%20hour
```

**Query Parameters:**
- `interval` (opcional): `1 hour`, `1 day`, etc. Padrão: `1 hour`

**Response (200):**
```json
[
  {
    "bucket": "2026-04-29T09:00:00Z",
    "latency": 15.5,
    "packet_loss": 0.2,
    "rx_signal": -18.5
  },
  {
    "bucket": "2026-04-29T10:00:00Z",
    "latency": 14.8,
    "packet_loss": 0.1,
    "rx_signal": -18.2
  }
]
```

---

### GET /api/monitoring/alerts/active
Listar alertas ativos

```
GET http://localhost:3001/api/monitoring/alerts/active
```

**Response (200):**
```json
[
  {
    "id": 1,
    "device_id": "device-001",
    "alert_type": "offline",
    "severity": "critical",
    "time": "2026-04-29T09:15:30Z",
    "resolved": false,
    "message": "Device offline for 30 minutes"
  }
]
```

---

## Auditoria - Log de Ações

### GET /api/audit
Listar últimos 50 logs de auditoria

```
GET http://localhost:3001/api/audit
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
    "user": "admin",
    "timestamp": "2026-04-29T10:25:30Z"
  },
  {
    "_id": "507f1f77bcf86cd799439012",
    "deviceId": "device-002",
    "serialNumber": "XYZ789UVW012",
    "action": "parameter_changed",
    "details": "SSID changed from 'Test' to 'NewSSID'",
    "user": "admin",
    "timestamp": "2026-04-29T10:20:15Z"
  }
]
```

---

### GET /api/audit/device/:deviceId
Listar logs de auditoria de um CPE específico

```
GET http://localhost:3001/api/audit/device/device-001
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
    "user": "admin",
    "timestamp": "2026-04-29T10:25:30Z"
  }
]
```

---

## Templates de Mensagem

### POST /api/templates
Criar novo template de notificação

```
POST http://localhost:3001/api/templates
Content-Type: application/json

{
  "name": "CPE Offline Alert",
  "subject": "Alerta: CPE desconectado",
  "body": "O CPE {{serialNumber}} desconectou da rede",
  "type": "SMS"
}
```

**Response (201):**
```json
{
  "_id": "507f1f77bcf86cd799439013",
  "name": "CPE Offline Alert",
  "subject": "Alerta: CPE desconectado",
  "body": "O CPE {{serialNumber}} desconectou da rede",
  "type": "SMS",
  "createdAt": "2026-04-29T10:30:00Z"
}
```

---

### GET /api/templates
Listar todos os templates

```
GET http://localhost:3001/api/templates
```

**Response (200):**
```json
[
  {
    "_id": "507f1f77bcf86cd799439013",
    "name": "CPE Offline Alert",
    "subject": "Alerta: CPE desconectado",
    "body": "O CPE {{serialNumber}} desconectou da rede",
    "type": "SMS",
    "createdAt": "2026-04-29T10:30:00Z"
  }
]
```

---

### DELETE /api/templates/:id
Deletar um template

```
DELETE http://localhost:3001/api/templates/507f1f77bcf86cd799439013
```

**Response (204):** Sem conteúdo (sucesso)

**Response (500):**
```json
{
  "error": "Erro ao deletar"
}
```

---

## Ações em Lote (Bulk Actions)

### POST /api/bulk-actions
Criar ação em lote (reboot múltiplos CPEs)

```
POST http://localhost:3001/api/bulk-actions
Content-Type: application/json

{
  "name": "Reboot morning maintenance",
  "action": "reboot",
  "deviceIds": ["device-001", "device-002", "device-003"],
  "scheduledFor": "2026-04-30T06:00:00Z",
  "status": "pending"
}
```

**Response (201):**
```json
{
  "_id": "507f1f77bcf86cd799439014",
  "name": "Reboot morning maintenance",
  "action": "reboot",
  "deviceIds": ["device-001", "device-002", "device-003"],
  "scheduledFor": "2026-04-30T06:00:00Z",
  "status": "pending",
  "createdAt": "2026-04-29T10:30:00Z"
}
```

---

### GET /api/bulk-actions
Listar todas as ações em lote

```
GET http://localhost:3001/api/bulk-actions
```

**Response (200):**
```json
[
  {
    "_id": "507f1f77bcf86cd799439014",
    "name": "Reboot morning maintenance",
    "action": "reboot",
    "deviceIds": ["device-001", "device-002", "device-003"],
    "scheduledFor": "2026-04-30T06:00:00Z",
    "status": "pending",
    "createdAt": "2026-04-29T10:30:00Z"
  }
]
```

---

## Webhook (Receber eventos do IXC)

### POST /api/webhooks/ixc
Receber notificações do IXC (sistema envia para cá)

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

**Response (200):**
```json
{
  "status": "success",
  "message": "Webhook received"
}
```

---

## Como Testar no Postman

### Opção 1: Importar Collection (Recomendado)

1. Abra o Postman
2. Click em **Import** → **Raw text**
3. Cole todo o JSON abaixo:

```json
{
  "info": {
    "name": "TR069 API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/health"
      }
    },
    {
      "name": "Listar CPEs",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/cpes"
      }
    },
    {
      "name": "Obter CPE por ID",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/cpes/device-001"
      }
    },
    {
      "name": "Reboot CPE",
      "request": {
        "method": "POST",
        "url": "http://localhost:3001/api/cpes/reboot",
        "body": {
          "mode": "raw",
          "raw": "{\"deviceId\": \"device-001\", \"serialNumber\": \"ABC123DEF456\"}"
        }
      }
    },
    {
      "name": "Dashboard Summary",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/monitoring/summary"
      }
    },
    {
      "name": "Histórico de Métricas",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/monitoring/history/ABC123DEF456?interval=1%20hour"
      }
    },
    {
      "name": "Alertas Ativos",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/monitoring/alerts/active"
      }
    },
    {
      "name": "Listar Auditoria",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/audit"
      }
    },
    {
      "name": "Auditoria do Device",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/audit/device/device-001"
      }
    },
    {
      "name": "Criar Template",
      "request": {
        "method": "POST",
        "url": "http://localhost:3001/api/templates",
        "body": {
          "mode": "raw",
          "raw": "{\"name\": \"CPE Offline\", \"subject\": \"Alerta\", \"body\": \"CPE offline\", \"type\": \"SMS\"}"
        }
      }
    },
    {
      "name": "Listar Templates",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/templates"
      }
    },
    {
      "name": "Criar Bulk Action",
      "request": {
        "method": "POST",
        "url": "http://localhost:3001/api/bulk-actions",
        "body": {
          "mode": "raw",
          "raw": "{\"name\": \"Reboot\", \"action\": \"reboot\", \"deviceIds\": [\"device-001\"], \"status\": \"pending\"}"
        }
      }
    },
    {
      "name": "Listar Bulk Actions",
      "request": {
        "method": "GET",
        "url": "http://localhost:3001/api/bulk-actions"
      }
    }
  ]
}
```

### Opção 2: Testar Manualmente

1. Abra Postman
2. Crie uma nova request
3. Cole a URL de uma rota acima
4. Cole o JSON do Body (se POST)
5. Click em **Send**

---

## Ordem Recomendada para Testar

```
1. GET /health                          ← Verificar servidor rodando
2. GET /api/cpes                        ← Ver todos os CPEs
3. GET /api/cpes/{id}                   ← Detalhes de um CPE
4. GET /api/monitoring/summary          ← Dashboard
5. GET /api/monitoring/alerts/active    ← Alertas
6. GET /api/audit                       ← Auditoria
7. POST /api/templates                  ← Criar template
8. GET /api/templates                   ← Listar templates
9. POST /api/bulk-actions               ← Criar ação em lote
10. POST /api/cpes/reboot               ← Reboot CPE
```

---

## Variáveis Importantes

| Campo | Valor Exemplo | Onde Usar |
|-------|---------------|-----------|
| `deviceId` | `device-001` | CPE routes |
| `serialNumber` | `ABC123DEF456` | Monitoramento |
| `templateId` | `507f1f77bcf86cd799439013` | DELETE template |
| `bulkActionId` | `507f1f77bcf86cd799439014` | Atualizar ação |

---

## Status Codes Esperados

| Code | Significado |
|------|------------|
| 200 | OK - Requisição bem-sucedida |
| 201 | Created - Recurso criado |
| 204 | No Content - Deletado com sucesso |
| 400 | Bad Request - Dados inválidos |
| 404 | Not Found - Recurso não existe |
| 500 | Internal Server Error - Erro no servidor |

---

## Pré-requisitos para Testar

```bash
# 1. Subir os serviços Docker
cd Backend
pnpm test:env:up

# 2. Esperar 5-10 segundos

# 3. Iniciar Backend (em outro terminal)
pnpm run dev

# 4. Abrir Postman e testar as rotas acima
```

**Dica:** Se receber `connect ECONNREFUSED`, é porque o Backend não está rodando. Execute `pnpm run dev` primeiro!



