# src/modules/cpe/

**Módulo principal** — gerencia dispositivos CPE (Customer Premises Equipment). É o coração do sistema, responsável por listar, criar, atualizar, deletar e executar operações nos dispositivos via GenieACS.

---

## Arquivos

### `cpe.routes.ts`

**Propósito:** Define todos os endpoints relacionados a CPEs. Conecta cada rota ao método correto do controller usando `applyRoute()`.

**Endpoints:**

```
GET    /api/cpes                                 → getAll
POST   /api/cpes                                 → create
PUT    /api/cpes/:id                             → update
DELETE /api/cpes/:id                             → deleteCpe
POST   /api/cpes/:id/reboot                      → reboot
POST   /api/cpes/:id/sync                        → sync
GET    /api/cpes/:id                             → getById
GET    /api/cpes/:id/health                      → getHealth
GET    /api/cpes/:id/logs                        → getLogs
POST   /api/cpes/schedule                        → scheduleTask
GET    /api/cpes/:id/connected-devices            → DiscoveryService.getConnectedHosts
GET    /api/cpes/:id/ports                       → DiscoveryService.getDevicePorts
GET    /api/cpes/:id/discovery                   → DiscoveryService.getNetworkDevices
GET    /api/cpes/:id/location                    → LocationService.getDeviceLocation
POST   /api/cpes/:id/diagnostics/ping            → DiagnosticService.runPing
POST   /api/cpes/:id/diagnostics/traceroute      → DiagnosticService.runTraceroute
GET    /api/cpes/:id/diagnostics/:type           → DiagnosticService.getResults
POST   /api/cpes/custom-rpc                      → RpcService.execute
GET    /api/cpes/:id/rpc-parameters              → RpcService.getWritableParameters
```

**Conceito: Separação de responsabilidades**
- Rotas de **diagnóstico** vão para `DiagnosticService` (não para `CpeController`)
- Rotas de **descoberta de rede** vão para `DiscoveryService`
- Rotas de **RPC customizado** vão para `RpcService`
- Isso mantém `CpeController` enxuto e cada service com responsabilidade única

---

### `cpe.controller.ts`

**Propósito:** Controller HTTP — recebe requisições, valida parâmetros, chama services e retorna respostas.

**Classe:** `CpeController` (métodos estáticos)

**Métodos:**

| Método | Decorators | Descrição |
|--------|------------|-----------|
| `getAll(req, res)` | `@Auth()` | Lista CPEs com filtros (serialNumber, model, firmware, status, ipAddress, pppoeUser, wanMac, productClass, hardwareVersion) |
| `getById(req, res)` | `@Auth()` | Busca CPE por ID |
| `create(req, res)` | `@Auth()` | Cria novo CPE via `GenieAcsService.registerDevice()` + log de auditoria |
| `update(req, res)` | `@Auth()` | Atualiza metadados do CPE |
| `deleteCpe(req, res)` | `@Auth()` | Deleta CPE do GenieACS e MongoDB + log |
| `reboot(req, res)` | `@Auth()` + `@RateLimit(10/min)` | Envia comando de reboot via GenieACS + log |
| `sync(req, res)` | `@Auth()` + `@RateLimit(10/min)` | Solicita sincronização (refreshObject) |
| `getHealth(req, res)` | `@Auth()` | Retorna status, uptime, latência, packet loss |
| `scheduleTask(req, res)` | `@Auth()` | Agenda tarefa futura via BullMQ (delay queue) |
| `getLogs(req, res)` | `@Auth()` | Busca logs de falhas do GenieACS |

**Variáveis de query usadas em `getAll`:**

```ts
const {
  serialNumber, model, firmware, status,
  ipAddress, pppoeUser, wanMac, productClass, hardwareVersion,
} = req.query as Record<string, string | undefined>;
```

Cada uma é opcional e usada para filtrar a lista de dispositivos.

**Conceito: Thin Controller**
- Controllers devem ser **finos** — só lidam com HTTP (req/res)
- Toda lógica de negócio vai nos **services**
- Auditoria é chamada diretamente no controller (cross-cutting)

---

### `cpe.service.ts` (`DeviceService`)

**Propósito:** Lógica de negócio para operações CRUD e consultas de CPE.

**Classe:** `DeviceService` (métodos estáticos)

**Interface:**

```ts
interface ListCpesParams {
  serialNumber?: string;
  model?: string;
  firmware?: string;
  status?: string;
  ipAddress?: string;
  pppoeUser?: string;
  wanMac?: string;
  productClass?: string;
  hardwareVersion?: string;
}
```

**Métodos:**

| Método | Parâmetros | Retorno | Descrição |
|--------|------------|---------|-----------|
| `list(params)` | `ListCpesParams` | `Promise<CpeEntity[]>` | Busca dispositivos "Pending" do MongoDB + dispositivos do GenieACS, enriquece com métricas |
| `getById(id)` | `id: string` | `Promise<CpeEntity>` | Busca device no GenieACS + métricas + sinal óptico |
| `update(id, updates, userEmail)` | `id`, `updates`, `userEmail` | `{ mongoUpdated: boolean }` | Atualiza metadados no MongoDB + log |
| `delete(id, userEmail)` | `id`, `userEmail` | `{ mongoDeleted: boolean }` | Deleta do GenieACS + MongoDB + log |
| `getHealth(id)` | `id: string` | `Promise<{ status, uptime, lastInform, latency, packetLoss, lastCheck }>` | Métricas de saúde do dispositivo |

**Fluxo de `list()`:**

```
1. Busca devices "Pending" no MongoDB (aguardando primeiro contato)
2. Busca devices no GenieACS com filtros
3. Para cada device:
   a. Tenta sinal óptico via GenieACS (getOpticalSignal)
   b. Se falhar, busca no TimescaleDB (device_metrics)
   c. Busca métricas de conectividade via MonitoringService
   d. Aplica filtros adicionais (status, ip, pppoe, mac)
4. Concatena pending + online e retorna
```

**Variáveis de métricas:**

```ts
let realSignal = 0;   // Sinal óptico (dBm) — fonte primária: GenieACS, fallback: TimescaleDB
let realCpu = 0;      // CPU usage (%) — do TimescaleDB
let realMem = 0;      // Memory usage (%) — do TimescaleDB
```

---

### `cpe.repository.ts`

**Propósito:** Acesso a dados MongoDB específico para CPEs.

**Classe:** `CpeRepository` (estende `BaseRepository<ICpeModel>`)

**Métodos específicos:**

| Método | Descrição |
|--------|-----------|
| `findBySerialNumber(serialNumber)` | Busca CPE por serial number |
| `findByGenieAcsId(genieAcsId)` | Busca CPE por ID do GenieACS |
| `findPending()` | Busca todos os CPEs com status "Pending" |

---

### `cpe.openapi.ts`

**Propósito:** Documentação OpenAPI de **todas** as rotas de CPE. Usa `registry.registerPath()` para cada endpoint.

**Função exportada:**

| Nome | Descrição |
|------|-----------|
| `registerCpeRoutes()` | Registra ~20 paths no OpenAPI registry |

**Schemas usados:** Importa schemas de `dto/cpe.schema.ts` e shared schemas.

---

### `diagnostic.service.ts`

**Propósito:** Executa diagnósticos de rede (ping e traceroute) nos dispositivos via TR-069.

**Classe:** `DiagnosticService` (métodos estáticos)

**Métodos:**

| Método | Descrição |
|--------|-----------|
| `runPing(req, res)` | Configura parâmetros de ping no device e seta `DiagnosticsState = 'Requested'` |
| `runTraceroute(req, res)` | Similar ao ping, mas para traceroute |
| `getResults(req, res)` | Lê resultados do diagnóstico do GenieACS |

**Mecanismo de detecção TR-181 vs TR-098:**

```ts
const isTr181 = !!device['Device'];
const paramBase = isTr181
  ? 'Device.IP.Diagnostics.IPPing.'
  : 'InternetGatewayDevice.IPPingDiagnostics.';
```

O parâmetro `DiagnosticsState` controla o ciclo de vida:
- `'None'` → inativo
- `'Requested'` → inicia o diagnóstico
- `'Running'` → em execução (não pode iniciar outro)
- `'Complete'` → resultados disponíveis

**Prevenção de concorrência:**

```ts
if (currentState === 'Requested' || currentState === 'Running') {
  return res.status(409).json({ error: 'Já existe um ping em andamento.' });
}
```

---

### `rpc.service.ts`

**Propósito:** Execução de comandos **RPC customizados** via TR-069. Permite enviar qualquer comando CWMP para o dispositivo, com validações de segurança.

**Classe:** `RpcService` (métodos estáticos)

**Constantes de segurança:**

```ts
// Parâmetros que PODEM ser alterados:
static readonly VALID_WRITE_PREFIXES = [
  'Device.WiFi.', 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.',
  'Device.IP.Diagnostics.', 'Device.Ethernet.', 'Device.Hosts.', ...
];

// Parâmetros BLOQUEADOS (nunca podem ser alterados):
static readonly BLOCKED_PREFIXES = [
  'Device.DeviceInfo.', 'Device.ManagementServer.',
  'Device.Users.', 'Device.Services.VoiceService.', ...
];

// RPCs permitidos:
static readonly ALLOWED_RPCS = [
  'setParameterValues', 'getParameterValues', 'refreshObject',
  'reboot', 'addObject', 'deleteObject', 'download', 'upload',
];
```

**Métodos:**

| Método | Descrição |
|--------|-----------|
| `execute(req, res)` | Aceita formato novo `{ deviceId, rpc, params }` ou legado `{ deviceId, parameter, value }` |
| `getWritableParameters(req, res)` | Retorna lista de parâmetros que podem ser alterados + RPCs suportados |

**Handlers internos:**

```ts
private static readonly rpcHandlers = {
  reboot: async () => GenieAcsService.reboot(deviceId),
  setParameterValues: async () => { /* valida + executa */ },
  getParameterValues: async () => GenieAcsService.getParameterValuesRaw(deviceId, params),
  refreshObject: async () => GenieAcsService.refreshObject(deviceId, objectName),
  addObject: async () => { /* valida path bloqueado + executa */ },
  deleteObject: async () => { /* valida path bloqueado + executa */ },
  download: async () => { /* valida fileType + executa */ },
  upload: async () => { /* valida fileType + executa */ },
};
```

**Segurança adicional:** Senhas são mascaradas nos logs de auditoria:

```ts
const safeDetails = params
  ? JSON.stringify(params).replace(/(KeyPassphrase|password|senha|pass|secret)([^"]*)/gi, '$1:***')
  : '';
```

---

### `discovery.service.ts` e `location.service.ts`

**Propósito (Discovery):** Descoberta de rede — dispositivos conectados ao CPE, portas, hosts na rede local.

**Propósito (Location):** Geolocalização do dispositivo (coordenadas, endereço).

Ambos usam `GenieAcsService.getDevices()` com `projection` específica.

---

### `entities/cpe.entity.ts`

**Propósito:** Interface pura do domínio — sem dependência de MongoDB ou GenieACS.

```ts
export interface CpeEntity {
  id: string;
  serialNumber: string;
  modelName: string;
  productClass: string;
  hardwareVersion: string;
  softwareVersion: string;
  status: 'Online' | 'Offline' | 'Warning' | 'Pending';
  ipAddress: string;
  pppoeUser: string;
  macAddress: string;
  uptime: number;
  lastInform: string;
  opticalSignal: number;      // dBm (ex: -18.5)
  cpuUsage: number;            // Percentual
  memUsage: number;            // Percentual
  latency: number;             // ms
  packetLoss: number;          // Percentual (0-100)
  trafficRx: number;           // Mbps
  trafficTx: number;           // Mbps
  genieAcsId: string | null;
  wifi24: { ssid, channel, clients, enabled };
  wifi5: { ssid, channel, clients, enabled };
}

export interface CreateCpeInput {
  serialNumber: string;
  modelName: string;
  ipAddress?: string;
  pppoeUser?: string;
}
```

---

### `mappers/cpe.mapper.ts`

**Propósito:** Converte dados do **MongoDB** e do **GenieACS** para `CpeEntity`.

**Funções:**

| Função | Origem → Destino | Descrição |
|--------|-----------------|-----------|
| `fromDocument(doc)` | `ICpeModel` (MongoDB) → `CpeEntity` | Converte documento do MongoDB. Usado para dispositivos "Pending" que ainda não apareceram no GenieACS |
| `fromGenieAcsDevice(device, metrics, opticalSignal, cpuUsage, memUsage)` | GenieACS device → `CpeEntity` | Converte o objeto retornado pela NBI (paths planos como `Device.WiFi.Radio.1.Enable`) em uma entidade tipada |

**Mapeamento de WiFi:**

```ts
wifi24: {
  ssid: device['InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID']?._value
     ?? device['Device.WiFi.SSID.1.SSID']?._value ?? 'N/A',
  channel: device['...WLANConfiguration.1.Channel']?._value ?? 0,
  clients: 0,  // Não disponível na NBI, sempre 0
  enabled: device['...WLANConfiguration.1.Enable']?._value ?? false,
}
```

**Conceito: Mapper Pattern**
- A entidade `CpeEntity` é **pura** (sem dependências externas)
- O mapper isola a transformação de dados entre formatos
- Se o GenieACS mudar o formato de resposta, só o mapper precisa ser alterado

---

### `models/cpe.model.ts`

**Propósito:** Schema Mongoose para a collection `Cpe` no MongoDB.

**Interface:**

```ts
export interface ICpeModel extends Document {
  serialNumber: string;
  modelName: string;
  ipAddress?: string;
  pppoeUser?: string;
  status: 'Pending' | 'Online' | 'Offline' | 'Warning';
  genieAcsId?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  city?: string;
  state?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**Índices:** `serialNumber` tem índice `unique: true` — não pode haver dois CPEs com o mesmo serial.

**Timestamps:** `{ timestamps: true }` adiciona `createdAt` e `updatedAt` automaticamente.

---

### `dto/`

**Propósito:** Schemas Zod de validação para todas as rotas de CPE.

**Arquivos:**

| Arquivo | Schemas | Descrição |
|---------|---------|-----------|
| `cpe.schema.ts` | `getCpesSchema`, `getCpeParamsSchema`, `createCpeSchema`, `rebootCpeSchema`, `syncCpeSchema`, `customRpcSchema`, `scheduleTaskSchema`, `pingDiagnosticSchema`, `tracerouteDiagnosticSchema`, `getDiagnosticParamsSchema`, `getConnectedDevicesSchema`, `getPortsSchema`, `getHealthSchema`, `getLogsSchema` | Schemas de validação + tipos inferidos |
| `cpe-model.schema.ts` | `cpeModelSchema`, `cpeStatusEnum` | Schema para serialização OpenAPI do modelo de CPE |

**Exemplo — `getCpesSchema`:**

```ts
export const getCpesSchema = paginationSchema.extend({
  productClass: z.string().optional(),
  hardwareVersion: z.string().optional(),
  status: z.enum(['Online', 'Offline', 'Warning']).optional(),
  search: z.string().optional(),
});
```

**Exemplo — `pingDiagnosticSchema`:**
```ts
export const pingDiagnosticSchema = z.object({
  id: deviceId,
  host: z.string().min(1),
  count: z.coerce.number().int().min(1).max(10).default(4),
  timeout: z.coerce.number().int().min(500).max(30000).default(1000),
  dataBlockSize: z.coerce.number().int().min(32).max(65535).default(64),
});
```

---

## Como modificar

- **Adicionar novo campo no CPE:** (1) adicione no schema Mongoose, (2) na interface `CpeEntity`, (3) no mapper, (4) no DTO de criação se necessário
- **Nova operação no dispositivo:** (1) adicione método no `GenieAcsService`, (2) crie método no service/controller, (3) adicione rota, (4) documente no openapi
- **Novo filtro de listagem:** adicione o campo em `ListCpesParams`, na query do controller, e no `DeviceService.list()`
- **Fix:** se um dispositivo aparece como "Offline" mas está online, verifique a lógica em `MonitoringService.getDeviceMetrics()` (ping pode estar falhando)
- **Fix:** se o sinal óptico vem como 0, verifique se o caminho do fabricante está em `OPTICAL_PATHS` no GenieAcsService
