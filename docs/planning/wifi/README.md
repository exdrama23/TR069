# Documentacao de Design - WiFi TR-069

## Visao Geral

Solucao completa para configuracao de WiFi dual-band (2.4GHz + 5GHz) em roteadores TR-069, utilizando o data model TR-181 com operacoes assincronas via BullMQ.

## Arquivos Implementados

### Backend (TypeScript/Node.js)

| Arquivo | Proposito |
|---|---|
| `Backend/src/types/wifi.types.ts` | Tipos TypeScript e constantes TR-181 |
| `Backend/src/types/wifi.schemas.ts` | Schemas Zod para validacao |
| `Backend/src/services/WifiService.ts` | Logica de negocio + integracao GenieACS |
| `Backend/src/controllers/WifiController.ts` | Endpoints HTTP REST |
| `Backend/src/queues/wifiQueue.ts` | Fila BullMQ para configuracao assincrona |
| `Backend/src/queues/wifiWorker.ts` | Worker que processa a fila WiFi |

### Frontend

| Arquivo | Proposito |
|---|---|
| `frontend/src/pages/DeviceDetail/tabs/WifiTab.tsx` | Aba de configuracao WiFi no dispositivo |
| `frontend/src/modules/Wifi/services/wifiService.ts` | Servico HTTP para endpoints WiFi |

## Data Model TR-181

```
Device.WiFi
  Radio.{i}
    Enable (Boolean)
    AutoChannelEnable (Boolean)
    Channel (Unsigned Int)
    OperatingChannelBandwidth (String)
    TransmitPower (Unsigned Int: 1-100)
  SSID.{i}
    SSID (String)
  AccessPoint.{i}
    SSIDAdvertisementEnabled (Boolean)
    Security
      ModeEnabled (String)
      KeyPassphrase (String)
    MUMIMOEnabled (Boolean)
    IsolationEnable (Boolean)
```

Indices: `{i}=1` para 2.4GHz, `{i}=2` para 5GHz.

## Arquitetura de Configuracao

A configuracao WiFi segue um padrao de grouped commit para evitar multiplas reinicializacoes de radio:

1. Usuario envia configuracao via REST
2. WifiController valida com Zod e enfileira job BullMQ
3. Worker processa o job com retry automatico (exponential backoff)
4. GenieACS NBI recebe os parametros agrupados e aplica no dispositivo
5. Resultado registrado em AuditLog

## Endpoints

| Method | Endpoint | Descricao |
|---|---|---|
| GET | `/api/cpes/:id/wifi` | Obter configuracao WiFi |
| POST | `/api/cpes/:id/wifi/:band` | Configurar banda (2.4ghz ou 5ghz) |
| GET | `/api/cpes/:id/wifi/job/:jobId` | Status do job de configuracao |

## Aspectos de Seguranca

- Senhas mascaradas no retorno (`********`)
- Auditoria completa no AuditLog
- Operacao assincrona evita timeout
- Validacao Zod em frontend e backend
