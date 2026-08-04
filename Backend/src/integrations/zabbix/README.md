# src/integrations/zabbix/

Integração com **Zabbix** — sistema de monitoramento de infraestrutura de rede. Usado para obter métricas de tráfego e histórico de sinal dos dispositivos.

---

## Arquivos

### `zabbix.service.ts`

**Propósito:** Cliente JSON-RPC para a API do Zabbix. Gerencia autenticação via token e fornece métodos para consultar métricas.

**Variável de classe:**

| Nome | Tipo | Escopo | Descrição |
|------|------|--------|-----------|
| `token` | `string \| null` | Privado (estático) | Token de autenticação Zabbix. Cacheado para reuso |

**Métodos estáticos:**

| Método | Parâmetros | Retorno | Descrição |
|--------|------------|---------|-----------|
| `login()` | — | `Promise<string>` (privado) | Autentica na API Zabbix e retorna token. Cacheia o token para evitar re-login |
| `sendMetric(host, key, value)` | `host: string`, `key: string`, `value: any` | `Promise<boolean>` | **Simulado** — apenas loga, não envia de fato |
| `getTraffic(hostId)` | `hostId: string` | `Promise<{ rx: number, tx: number }>` | Obtém tráfico de rede (rx/tx em Mbps) de um host |
| `getHistory(hostId)` | `hostId: string` | `Promise<Array<{ time: string, value: number }>>` | Obtém histórico de sinal (últimos 12 pontos) |

**Fluxo de autenticação:**

```ts
private static async login() {
  if (this.token) return this.token;  // Usa token cacheado

  const response = await axios.post(env.ZABBIX_URL!, {
    jsonrpc: '2.0',
    method: 'user.login',
    params: { user: env.ZABBIX_USER, password: env.ZABBIX_PASS },
    id: 1,
    auth: null,
  });

  this.token = response.data.result;
  return this.token;
}
```

**Método `getTraffic` em detalhe:**

```ts
static async getTraffic(hostId: string) {
  const auth = await this.login();

  // 1. Busca itens de tráfego do host
  const response = await axios.post(env.ZABBIX_URL!, {
    jsonrpc: '2.0',
    method: 'item.get',
    params: {
      output: ['lastvalue', 'key_'],
      hostids: hostId,
      search: { key_: 'net.if.in' }  // Busca por interface de rede
    },
    id: 2,
    auth,
  });

  // 2. Extrai rx e tx dos resultados
  const rx = items.find((i: any) => i.key_.includes('in'))?.lastvalue || 0;
  const tx = items.find((i: any) => i.key_.includes('out'))?.lastvalue || 0;

  // 3. Converte de bytes para Mbps
  return { rx: parseFloat(rx) / 1024 / 1024, tx: parseFloat(tx) / 1024 / 1024 };
}
```

**Método `getHistory` em detalhe:**

```ts
static async getHistory(hostId: string) {
  const auth = await this.login();

  // 1. Pega item ID do sinal
  const itemsResponse = await axios.post(..., { search: { key_: 'signal.rx' } });
  const itemId = itemsResponse.data.result[0]?.itemid;

  // 2. Busca histórico do item
  const historyResponse = await axios.post(..., {
    method: 'history.get',
    params: { history: 0, itemids: itemId, sortfield: 'clock', sortorder: 'DESC', limit: 12 }
  });

  // 3. Formata para o frontend
  return historyResponse.data.result.map((h: any) => ({
    time: new Date(h.clock * 1000).toLocaleTimeString(...),
    value: parseFloat(h.value)
  })).reverse();
}
```

**Exemplo de uso:**

```ts
import ZabbixService from '../../integrations/zabbix/zabbix.service';

// Tráfego atual
const traffic = await ZabbixService.getTraffic('12345');
// { rx: 15.3, tx: 2.1 }  ← em Mbps

// Histórico de sinal
const history = await ZabbixService.getHistory('12345');
// [{ time: '14:00', value: -18.5 }, { time: '14:05', value: -19.0 }, ...]
```

**⚠️ Observações importantes:**
- `sendMetric()` é **simulado** — apenas loga a métrica, não envia para o Zabbix. Em produção, precisa ser implementado
- `getHistory` assume `history: 0` (tipo "numeric float") — pode variar conforme configuração do Zabbix
- `getTraffic` faz busca por `net.if.in` — se o host usar keys diferentes, não vai encontrar

**Conceito: JSON-RPC**
- Diferente de REST, JSON-RPC usa um único endpoint POST com método e parâmetros no body
- `id` é um número sequencial para correlacionar requisições e respostas
- `auth: null` no login, `auth: token` nas demais chamadas
- O campo `jsonrpc: '2.0'` é obrigatório

---

## Como modificar

- **Implementar `sendMetric` real:** substitua o `logger.info` por uma chamada `axios.post` com método `'trapper.send'` ou `'history.push'`
- **Adicionar nova métrica:** crie método que chama `item.get` com o `search` adequado
- **Fix:** se `getTraffic` retorna 0, verifique (1) se o `hostId` está correto, (2) se as keys no Zabbix são `net.if.in`/`net.if.out`, (3) se o Zabbix URL está acessível
- **Fix:** se `getHistory` retorna array vazio, o `history` type pode estar diferente — tente `history: 3` (numeric unsigned) 
