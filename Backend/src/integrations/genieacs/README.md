# src/integrations/genieacs/

Integração com **GenieACS** — o servidor ACS (Auto-Configuration Server) que gerencia dispositivos via protocolo **TR-069/CWMP**. A comunicação é feita através da **NBI (Northbound Interface)** REST API do GenieACS.

---

## Arquivos

### `genieacs.service.ts`

**Propósito:** Cliente HTTP que encapsula todas as chamadas à API NBI do GenieACS. Cada método mapeia uma operação TR-069.

**Configuração:**

```ts
const nbi = axios.create({
  baseURL: env.GENIEACS_URL,         // URL base (ex: http://genieacs:7557)
  timeout: 30000,                      // 30s timeout
  // Autenticação básica (se configurada):
  ...(env.GENIEACS_USER ? { auth: { username: ..., password: ... } } : {}),
});
```

**Métodos estáticos:**

| Método | Parâmetros | Retorno | Descrição |
|--------|------------|---------|-----------|
| `createTask(deviceId, task, connectionRequest?)` | `deviceId`, `task: any`, `connectionRequest: boolean` (default `true`) | `{ status, detail, data }` | Cria uma task no dispositivo. Tenta com `connection_request` primeiro; fallback para fila |
| `getDeviceSummary(deviceId)` | `deviceId` | `object \| null` | Busca dados completos de um dispositivo |
| `getDevices(query)` | `query: object` | `array` | Lista dispositivos com filtro. A query é passada como JSON string |
| `reboot(deviceId)` | `deviceId` | `{ status, detail, data }` | Reinicia o dispositivo (task `reboot` com fallback) |
| `setParameter(deviceId, parameter, value)` | `deviceId`, `parameter: string`, `value: any` | `{ status, detail, data }` | Altera UM parâmetro TR-069. Inferência automática do tipo CWMP |
| `setMultipleParameters(deviceId, parameterValues)` | `deviceId`, `parameterValues: [string, any, string?][]` | `{ status, detail, data }` | Altera VÁRIOS parâmetros em UMA chamada (atômico) |
| `refreshObject(deviceId, objectPath)` | `deviceId`, `objectPath: string` | `response.data` | Solicita ao dispositivo que atualize um objeto |
| `getConnectedDevices(deviceId)` | `deviceId` | `object \| null` | Lista dispositivos conectados ao CPE (LAN hosts, WiFi clients) |
| `getDevicePorts(deviceId)` | `deviceId` | `object \| null` | Lista portas Ethernet e suas configurações |
| `addObject(deviceId, objectName)` | `deviceId`, `objectName` | `{ status, detail, data }` | Adiciona nova instância de objeto TR-069 |
| `deleteObject(deviceId, objectName)` | `deviceId`, `objectName` | `{ status, detail, data }` | Remove instância de objeto TR-069 |
| `factoryReset(deviceId)` | `deviceId` | `{ status, detail, data }` | Restaura configuração de fábrica |
| `getParameterValuesRaw(deviceId, parameters)` | `deviceId`, `parameters: string[]` | `object \| null` | Lê valores de parâmetros específicos |
| `getDeviceLogs(deviceId)` | `deviceId` | `array` | Busca falhas/eventos do dispositivo no GenieACS |
| `getDiagnosticResults(deviceId, projection)` | `deviceId`, `projection: string[]` | `object \| null` | Obtém resultados de diagnóstico (ping/traceroute) |
| `getParameterValues(deviceId, parameters)` | `deviceId`, `parameters: string[]` | `Record<string, any> \| null` | Lê parâmetros resolvendo caminhos aninhados |
| `upgradeFirmware(deviceId, fileUrl, fileSize, fileName)` | `deviceId`, `fileUrl`, `fileSize`, `fileName` | `{ status, detail, data }` | Inicia upgrade de firmware via task `download` |
| `applyTemplateToDevice(deviceId, parsedParameters)` | `deviceId`, `parsedParameters: Record<string, string \| number \| boolean>` | igual a `setMultipleParameters` | Aplica parâmetros de um template ao dispositivo |
| `downloadFile(fileName)` | `fileName` | `Buffer` | Baixa arquivo do filesystem do GenieACS |
| `requestBackup(deviceId, fileName)` | `deviceId`, `fileName` | `{ status, data }` | Solicita UPLOAD de configuração da CPE para o ACS (FileType 1) |
| `restoreBackup(deviceId, fileUrl, fileName)` | `deviceId`, `fileUrl`, `fileName` | `{ status, data }` | Restaura configuração na CPE via DOWNLOAD (FileType 3) |
| `deleteFileFromACS(fileName)` | `fileName` | `boolean` | Remove arquivo do filesystem do GenieACS |
| `syncPreset(name, weight, precondition, configurations)` | `name`, `weight`, `precondition`, `configurations` | `response.data` | Sincroniza um Preset com o GenieACS |
| `deletePreset(name)` | `name` | `boolean` | Remove um Preset |
| `deleteDevice(deviceId)` | `deviceId` | `boolean` | Remove dispositivo do GenieACS |
| `registerDevice(data)` | `data: { serialNumber, modelName, ipAddress?, pppoeUser? }` | `object` | Registra CPE no MongoDB + tenta registrar no GenieACS |
| `getOpticalSignal(deviceId)` | `deviceId` | `number \| null` | Busca sinal óptico do CPE em múltiplos paths possíveis |

**Constantes privadas:**

```ts
private static readonly OPTICAL_PATHS = [
  'Device.X_ZTE-COM_PON.Power',      // ZTE
  'Device.X_HW_COM_PON.Power',       // Huawei
  'Device.X_FiberHome_PON.Power',    // FiberHome
  'Device.X_ASB_COM_PON.Power',      // ASB
  'Device.Optical.SignalLevel',      // Genérico
  'Device.PON.Interface.1.Stats.OpticalSignalLevel',  // Alternativo
  'InternetGatewayDevice.X_ZTE-COM_PON.Power',        // TR-098 ZTE
  'InternetGatewayDevice.X_HW_COM_PON.Power',         // TR-098 Huawei
];
```

**Estratégia de fallback (padrão em métodos de task):**

```ts
static async createTask(deviceId: string, task: any, connectionRequest = true) {
  try {
    // Tenta com connection_request (imediato — dispositivo responde na hora)
    const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, task);
    return { status: 'success', detail: 'Imediato', data: response.data };
  } catch {
    // Se falhar (ex: dispositivo offline), tenta sem — fica na fila do ACS
    const fallbackResponse = await nbi.post(`/devices/${deviceId}/tasks`, task);
    return { status: 'queued', detail: 'Agendado (Fallback)', data: fallbackResponse.data };
  }
}
```

**Função auxiliar privada:**

```ts
private static resolveNestedPath(obj: any, pathStr: string): any {
  // Converte 'Device.WiFi.Radio.1.Enable' em obj['Device']['WiFi']['Radio']['1']['Enable']
  const parts = pathStr.split('.');
  let current = obj;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    if (!(part in current)) return undefined;
    current = current[part];
  }
  return current;
}
```

**Exemplo de uso:**

```ts
import GenieAcsService from '../../integrations/genieacs/genieacs.service';

// Reboot com fallback automático
const result = await GenieAcsService.reboot('abc123');

// Listar dispositivos com filtro
const devices = await GenieAcsService.getDevices({
  'DeviceID.ProductClass': 'F670L'
});

// Alterar SSID WiFi (atômico)
await GenieAcsService.setMultipleParameters('abc123', [
  ['Device.WiFi.SSID.1.SSID', 'MinhaRede', 'xsd:string'],
  ['Device.WiFi.AccessPoint.1.Security.KeyPassphrase', 'senha123', 'xsd:string'],
]);

// Buscar sinal óptico
const signal = await GenieAcsService.getOpticalSignal('abc123');
```

**Conceito: Integração via NBI + Fallback Pattern**
- A NBI do GenieACS é uma API REST que permite executar operações CWMP sem implementar o protocolo
- `connection_request` diz ao ACS para contatar o dispositivo **imediatamente** (via CWMP Connection Request)
- Se o dispositivo estiver offline, o fallback coloca na fila — o ACS executa quando o dispositivo reconectar
- `OPTICAL_PATHS` tenta múltiplos paths porque cada fabricante (ZTE, Huawei, FiberHome) usa um path diferente

---

## Como modificar

- **Adicionar nova operação TR-069:** crie um método que chama `nbi.post()` ou `nbi.get()` com os parâmetros adequados
- **Adicionar path de fabricante:** adicione à `OPTICAL_PATHS` ou crie constante semelhante para outros parâmetros
- **Mudar timeout:** altere `timeout: 30000` no `axiosConfig`
- **Fix:** se `getOpticalSignal` retorna `null` mesmo com dispositivo online, adicione o path específico do fabricante à `OPTICAL_PATHS`
- **Fix:** se `createTask` sempre cai no fallback (status 'queued'), o dispositivo pode estar offline ou o connection request não está configurado no ACS
