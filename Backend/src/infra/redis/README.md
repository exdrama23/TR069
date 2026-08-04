# src/infra/redis/

Configuração do cliente **Redis**, usado tanto para **cache** quanto como backend do **BullMQ** (filas de tarefas assíncronas).

---

## Arquivos

### `config.ts`

**Propósito:** Configuração única do Redis usada por toda a aplicação. Exporta um objeto `RedisOptions` compatível com `ioredis`.

**Variável exportada:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `redisConfig` | `RedisOptions` | Configuração padrão para criar conexões Redis |

**Campos da configuração:**

```ts
const redisConfig: RedisOptions = {
  host: process.env.REDIS_HOST || 'localhost',   // Host do Redis
  port: parseInt(process.env.REDIS_PORT || '6379'), // Porta (default: 6379)
  maxRetriesPerRequest: null,  // Null = sem limite de retry (essencial para BullMQ!)
};
```

**Detalhe importante:** `maxRetriesPerRequest: null` é **obrigatório** quando usado com BullMQ. Caso contrário, se uma operação falhar, o BullMQ pode parar de funcionar. Esse valor `null` significa "não limite as tentativas de reconexão".

**Exemplo de uso — BullMQ:**

```ts
import redisConfig from '../../infra/redis/config';

export const myQueue = new Queue('my-queue', {
  connection: redisConfig,           // ← usa a config compartilhada
  defaultJobOptions: { attempts: 3 },
});
```

**Exemplo de uso — Cache (via ioredis direto):**

```ts
import Redis from 'ioredis';
import redisConfig from '../../infra/redis/config';

const client = new Redis(redisConfig);
await client.setex('chave', 300, 'valor'); // TTL 5 min
```

**Conceito: Cliente Redis único compartilhado**
- A config é definida **uma vez** aqui
- BullMQ, Cache Service, e qualquer outro consumidor do Redis usam a **mesma configuração**
- Se precisar mudar host/porta, altera em **um lugar só**

---

## Como modificar

- **Mudar host/porta:** altere `REDIS_HOST` e `REDIS_PORT` no `.env`
- **Adicionar senha (Redis Auth):** adicione `password: process.env.REDIS_PASSWORD` ao objeto
- **Usar cluster Redis:** troque a config por `new Redis.Cluster([...])`
- **Fix:** se o BullMQ está dando erro `connect ECONNREFUSED`, verifique se o Redis está rodando e se as variáveis de ambiente estão corretas
- **Fix:** se `maxRetriesPerRequest` estiver definido como número, o BullMQ pode parar de processar filas após esse número de falhas
