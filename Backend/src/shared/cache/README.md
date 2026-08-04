# src/shared/cache/

Wrapper para **Redis como cache**. Fornece funções simples para guardar e recuperar dados com TTL (time-to-live) automático.

---

## Arquivos

### `index.ts`

**Propósito:** Cliente Redis singleton com funções utilitárias de cache.

**Funções exportadas:**

| Nome | Parâmetros | Retorno | Descrição |
|------|------------|---------|-----------|
| `getCacheClient()` | — | `Redis` | Retorna (ou cria) o cliente Redis singleton |
| `setCache(key, value, ttlSeconds?)` | `key: string`, `value: unknown`, `ttlSeconds: number = 300` | `Promise<void>` | Armazena valor serializado em JSON com TTL |
| `getCache<T>(key)` | `key: string` | `Promise<T \| null>` | Recupera e desserializa valor do cache |
| `delCache(key)` | `key: string` | `Promise<void>` | Remove chave do cache |
| `buildDeviceKey(serialNumber, suffix)` | `serialNumber: string`, `suffix: string` | `string` | Constrói chave padronizada: `device:{serial}:{suffix}` |

**Configuração do cliente:**

```ts
function getCacheClient(): Redis {
  if (!client) {
    client = new Redis(redisConfig);     // Usa config de infra/redis/config.ts
    client.on('error', (err) => {
      logger.error({ error: err }, '[Cache] Redis Error');
    });
  }
  return client;
}
```

**Exemplo de uso:**

```ts
import { getCache, setCache, delCache, buildDeviceKey } from '../../shared/cache';

// Cachear métricas de um dispositivo por 5 minutos
const key = buildDeviceKey('ABC123', 'metrics');
await setCache(key, { cpu: 45, mem: 60 }, 300);

// Recuperar do cache
const cached = await getCache<{ cpu: number; mem: number }>(key);
if (cached) {
  return cached; // Usa dado do cache
}

// Invalidar cache
await delCache(key);
```

**Conceito: Cache-aside (Lazy Loading)**
- O padrão é: (1) tentar ler do cache, (2) se não existir, buscar da fonte original, (3) salvar no cache, (4) retornar
- `buildDeviceKey` garante nomes de chave consistentes (evita colisões)
- TTL evita que dados fiquem obsoletos para sempre

---

## Como modificar

- **Mudar TTL padrão:** altere o valor `300` (5 min) no parâmetro `ttlSeconds`
- **Adicionar função de cache:** crie novos helpers (ex: `getOrSet(key, fetchFn, ttl)` que faz get + fallback + set)
- **Fix:** se o cache não está funcionando, verifique se o Redis está rodando e se `REDIS_HOST` está correto
- **Fix:** se `getCache` retorna `null` para dados que existem, pode ser problema de serialização JSON (valores circulares ou `undefined`)
