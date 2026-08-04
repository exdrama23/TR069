# src/modules/wifi/

Módulo de **configuração Wi-Fi** para dispositivos TR-069. Suporta bandas dual-band (2.4GHz e 5GHz) com operação **assíncrona via fila BullMQ**, garantindo atomicidade e retry automático.

---

## Arquivos

### `wifi.module.ts`

**Propósito:** Barrel file do módulo — re-exporta service e routes.

```ts
export { wifiService as WifiService } from './wifi.service';
export { wifiRoutes } from './wifi.routes';
```

---

### `wifi.service.ts`

**Propósito:** Lógica de negócio para configuração Wi-Fi. Orquestra a comunicação com o GenieACS NBI de forma **atômica** — todos os parâmetros são enviados em uma única chamada.

**Classe:** `WifiService` (instanciada como singleton: `export const wifiService = new WifiService()`)

**Variáveis privadas:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `nbiUrl` | `string` | URL base do GenieACS NBI (de `env.GENIEACS_URL`) |
| `nbiUsername` | `string \| undefined` | Usuário de autenticação (de `env.GENIEACS_USER`) |
| `nbiPassword` | `string` | Senha (de `env.GENIEACS_PASS`) |

**Métodos públicos:**

| Método | Parâmetros | Retorno | Descrição |
|--------|------------|---------|-----------|
| `configureRadio(settings)` | `WifiRadioSettings` | `Promise<WifiTaskResponse>` | Configura rádio Wi-Fi (enable, autoChannel, channel, bandwidth, transmitPower) |
| `configureAccessPoint(settings)` | `WifiAccessPointSettings` | `Promise<WifiTaskResponse>` | Configura SSID, segurança, MU-MIMO, isolamento de AP |
| `changePassword(deviceId, apIndex, newPassword)` | `deviceId`, `apIndex`, `newPassword` | `Promise<WifiTaskResponse>` | Altera apenas a senha — sem modificar outros parâmetros |
| `getWifiSettings(deviceId)` | `deviceId` | `Promise<object>` | Obtém configurações atuais (TR-181 com fallback TR-098) |
| `getTaskStatus(deviceId, taskId)` | `deviceId`, `taskId` | `Promise<WifiTaskResponse \| null>` | Polling de status de task |

**Fluxo de `configureRadio`:**

```ts
async configureRadio(settings: WifiRadioSettings) {
  // 1. Valida com Zod
  await WifiConfigPayloadSchema.parseAsync({ ... });

  // 2. Monta parâmetros TR-181
  const parameters = [
    { name: 'Device.WiFi.Radio.1.Enable', value: settings.enable },
    { name: 'Device.WiFi.Radio.1.AutoChannelEnable', value: settings.autoChannel },
    // ... condicional: se autoChannel=false, adiciona channel
  ];

  // 3. Envia TUDO de uma vez (atômico)
  const taskResponse = await this.executeParameterSetTask(deviceId, parameters);

  // 4. Retorna resposta com lista de parâmetros alterados
  return { taskId, deviceId, status: 'pending', appliedChanges, ... };
}
```

**Método privado:**

| Método | Descrição |
|--------|-----------|
| `executeParameterSetTask(deviceId, parameters)` | Cria client axios NBI, envia `setParameterValues` com TODOS os parâmetros em um POST |
| `inferCWMPType(path, value)` | Infere o tipo CWMP (`xsd:string`, `xsd:boolean`, `xsd:unsignedInt`) do valor |
| `extractRadioIndexFromTask(task)` | Extrai radioIndex dos parameterValues de uma task |
| `inferBandFromRadioIndex(radioIndex)` | Converte radioIndex ('1', '2') para banda ('2.4GHz', '5GHz') |
| `getValueByPath(obj, path)` | Navega em objeto aninhado por path string |
| `mapTR098Security(beaconType, encryption)` | Mapeia segurança TR-098 (BeaconType) para formato padronizado |

**Conceito: Atomicidade na configuração Wi-Fi**
- Em vez de enviar 5 comandos separados (um para cada parâmetro), envia **todos de uma vez**
- O dispositivo reinicia o rádio **apenas uma vez**
- Se um comando falhasse no meio, o rádio poderia ficar em estado inconsistente

**Exemplo de uso:**

```ts
import { wifiService } from './wifi.service';

// Configurar rede 2.4GHz
await wifiService.configureRadio({
  deviceId: 'abc123',
  radioIndex: '1',
  band: '2.4GHz',
  enable: true,
  autoChannel: true,
  bandwidth: '20MHz',
  transmitPower: 100,
});

// Configurar SSID + senha
await wifiService.configureAccessPoint({
  deviceId: 'abc123',
  apIndex: '1',
  ssid: 'MinhaRede',
  ssidAdvertisementEnabled: true,
  securityMode: 'WPA2-Personal',
  password: 'senha1234',
});

// Apenas trocar senha
await wifiService.changePassword('abc123', '1', 'novaSenha123');
```

---

### `wifi.routes.ts`

**Propósito:** Rotas HTTP para configuração Wi-Fi. Diferente dos outros módulos, as rotas são definidas **diretamente** (não usa `applyRoute` com decorators) — usam `authMiddleware` manualmente.

**Endpoints:**

```
GET  /api/cpes/:id/wifi              → getWifiSettings (settings atuais)
POST /api/cpes/:id/wifi/:band        → Enfileira configuração (2.4ghz/5ghz)
GET  /api/cpes/:id/wifi/job/:jobId   → Status do job BullMQ
```

**Fluxo de POST:**

```ts
router.post('/:id/wifi/:band', async (req, res) => {
  // 1. Extrai e valida parâmetros
  const band = qs(req.params.band);
  const radioIndex = band === '2.4ghz' ? '1' : '2';

  // 2. Valida com Zod
  const validatedRadio = WifiRadioSettingsSchema.parse({ ... });
  const validatedAP = WifiAccessPointSettingsSchema.parse({ ... });

  // 3. Se senha é mascarada ('********'), não envia
  if (validatedAP.password === '********') delete validatedAP.password;

  // 4. Enfileira no BullMQ
  const job = await wifiConfigQueue.add(`wifi_config_${id}_${band}`, {
    deviceId: id, radioSettings, accessPointSettings, userId
  });

  // 5. Log de auditoria
  await AuditLog.create({ ... });

  // 6. Retorna 202 Accepted com jobId
  res.status(202).json({ jobId: job.id, status: 'accepted', message: '...' });
});
```

---

### `queues/`

#### `wifi.queue.ts`

**Propósito:** Definição da **fila BullMQ** para configuração Wi-Fi.

**Variável exportada:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `wifiConfigQueue` | `Queue` | Fila BullMQ com 5 tentativas, backoff exponencial de 10s |

**Configuração:**

```ts
export const wifiConfigQueue = new Queue('wifi-config-queue', {
  connection: { host: env.REDIS_HOST, port: env.REDIS_PORT },
  defaultJobOptions: {
    attempts: 5,                           // Máximo 5 tentativas
    backoff: { type: 'exponential', delay: 10000 },  // 10s, 20s, 40s, 80s, 160s
    removeOnComplete: true,                // Remove jobs completos (economia de memória)
    removeOnFail: false,                   // Mantém jobs falhos para debug
  },
});
```

#### `wifi.worker.ts`

**Propósito:** **Worker** que processa os jobs da fila de configuração Wi-Fi. Executa a comunicação real com o GenieACS.

**Configuração do Worker:**

```ts
export const wifiWorker = new Worker('wifi-config-queue', async (job: Job) => {
  // Lógica de processamento
}, {
  connection: redisConfig,
  concurrency: 5,  // 5 jobs simultâneos
});
```

**Fluxo do Worker:**

```
1. Detecta se device é TR-181 (Device.WiFi existe) ou TR-098 (InternetGatewayDevice)
2. Monta TODOS os parâmetros (rádio + SSID + segurança) em um array
3. Envia setParameterValues via NBI GenieACS com connection_request
4. Se device offline (HTTP 409): joga erro → BullMQ faz retry exponencial automático
5. Se sucesso: retorna { status: 'success', taskId }
```

**Eventos do Worker:**

```ts
wifiWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, 'Wi-Fi Config Job Failed');
});

wifiWorker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Wi-Fi Config Job Completed');
});
```

**Conceito: Fila Assíncrona com Retry**
- O POST da rota retorna **imediatamente** com status 202 (Accepted)
- O processamento real acontece no worker em background
- Se o dispositivo estiver offline, o BullMQ tenta novamente com backoff exponencial
- O frontend faz polling em `GET /:id/wifi/job/:jobId` para saber quando terminar

---

### `types/`

#### `wifi.types.ts`

**Propósito:** Tipos TypeScript e constantes do módulo Wi-Fi.

**Tipos:**

| Nome | Descrição |
|------|-----------|
| `RadioBand` | `'2.4GHz' \| '5GHz'` |
| `SecurityMode` | `'None' \| 'WPA2-Personal' \| 'WPA2/WPA3-Personal'` |
| `Bandwidth` | `'20MHz' \| '40MHz' \| '80MHz' \| '160MHz'` |
| `WifiRadioSettings` | Configuração do rádio: enable, autoChannel, channel, bandwidth, transmitPower |
| `WifiAccessPointSettings` | Configuração do AP: ssid, ssidAdvertisementEnabled, securityMode, password, muMimo, isolation |
| `WifiConfigPayload` | União de radioSettings + accessPointSettings |
| `WifiTaskResponse` | Resposta padronizada: taskId, deviceId, status, timestamp, appliedChanges |

**Constantes:**

| Nome | Valor | Descrição |
|------|-------|-----------|
| `VALID_CHANNELS_2_4GHZ` | `[1, 2, ..., 13]` | Canais válidos para 2.4GHz |
| `VALID_CHANNELS_5GHZ` | `[36, 40, ..., 216]` | Canais válidos para 5GHz (UNII-1 a UNII-4) |
| `RADIO_INDEX_MAP` | `{ '2.4GHz': '1', '5GHz': '2' }` | Mapeamento banda → índice |
| `TR181_PATHS` | Objeto de funções | Gera paths TR-181 para cada parâmetro |

**TR181_PATHS em detalhe:**

```ts
export const TR181_PATHS = {
  RADIO_ENABLE:      (i) => `Device.WiFi.Radio.${i}.Enable`,
  RADIO_AUTO_CHANNEL:(i) => `Device.WiFi.Radio.${i}.AutoChannelEnable`,
  RADIO_CHANNEL:     (i) => `Device.WiFi.Radio.${i}.Channel`,
  RADIO_BANDWIDTH:   (i) => `Device.WiFi.Radio.${i}.OperatingChannelBandwidth`,
  RADIO_TX_POWER:    (i) => `Device.WiFi.Radio.${i}.TransmitPower`,
  RADIO_STANDARDS:   (i) => `Device.WiFi.Radio.${i}.SupportedStandards`,
  SSID_NAME:         (i) => `Device.WiFi.SSID.${i}.SSID`,
  AP_SSID_ADV:       (i) => `Device.WiFi.AccessPoint.${i}.SSIDAdvertisementEnabled`,
  AP_SECURITY_MODE:  (i) => `Device.WiFi.AccessPoint.${i}.Security.ModeEnabled`,
  AP_SECURITY_PASS:  (i) => `Device.WiFi.AccessPoint.${i}.Security.KeyPassphrase`,
  AP_MU_MIMO:        (i) => `Device.WiFi.AccessPoint.${i}.MUMIMOEnabled`,
  AP_ISOLATION:      (i) => `Device.WiFi.AccessPoint.${i}.IsolationEnable`,
} as const;
```

#### `wifi.schemas.ts`

**Propósito:** Schemas Zod de validação para configuração Wi-Fi.

**Schemas:**

| Nome | Descrição |
|------|-----------|
| `WifiRadioSettingsSchema` | Valida radioSettings com refinements: channel obrigatório se autoChannel=false, canal válido para a banda, bandwidth compatível |
| `WifiAccessPointSettingsSchema` | Valida accessPointSettings: SSID 1-32 chars, password 8-63 chars, caracteres imprimíveis ASCII |
| `WifiConfigPayloadSchema` | Valida payload completo + garante que radioIndex === apIndex |
| `WifiPasswordChangeSchema` | Valida troca de senha (apenas password, sem outros campos) |

**Refinements (`.refine()` e `.transform()`):**

```ts
// Se autoChannel=true, remove channel (null)
.transform((data) => data.autoChannel ? { ...data, channel: null } : data)

// Canal é obrigatório se autoChannel=false
.refine((data) => { ... }, { message: 'Channel is required when Auto Channel is disabled' })

// Canal deve ser válido para a banda
.refine((data) => { ... }, { message: 'Invalid channel for selected band' })

// 160MHz só funciona em canais específicos (36, 52, 100, 149)
.refine((data) => { ... }, { message: 'Invalid bandwidth for selected channel' })
```

---

## Como modificar

- **Adicionar novo parâmetro Wi-Fi (ex: WPS):** (1) adicione path em `TR181_PATHS`, (2) adicione campo na interface, (3) adicione no schema Zod, (4) inclua no worker e no service
- **Nova banda (ex: 6GHz):** (1) adicione ao tipo `RadioBand`, (2) adicione canais válidos, (3) atualize `RADIO_INDEX_MAP`, (4) adicione lógica no worker
- **Mudar retry:** altere `attempts` e `backoff` na config da queue
- **Fix:** se a configuração Wi-Fi não está sendo aplicada, verifique (1) o status do job no BullMQ, (2) os logs do worker, (3) se o dispositivo suporta TR-181 ou TR-098
- **Fix:** se o job fica "stuck" (sempre pendente), o worker pode não estar rodando — verifique se o worker é importado em `index.ts` (linha 33)
