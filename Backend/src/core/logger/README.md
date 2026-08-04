# src/core/logger/

Log estruturado usando a lib **Pino** — um dos loggers mais rápidos do ecossistema Node.js. Em desenvolvimento, usa `pino-pretty` para saída colorida legível. Em produção, gera JSON puro para ingestão por ferramentas como Elasticsearch, Datadog ou Grafana Loki.

---

## Arquivos

### `logger.ts`

**Propósito:** Instância única do logger Pino configurada por ambiente.

**Variável exportada:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `logger` | `Pino.Logger` | Instância do logger pronta para uso |

**Configuração:**

```ts
const logger = pino(
  process.env.NODE_ENV !== 'production'
    ? {
        level: process.env.LOG_LEVEL || 'info',
        transport: {
          target: 'pino-pretty',         // Saída colorida no terminal
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss Z', // Hora local legível
            ignore: 'pid,hostname',      // Oculta info irrelevante no dev
          },
        },
      }
    : { level: process.env.LOG_LEVEL || 'info' }  // JSON puro em prod
);
```

**Níveis de log (do mais urgente ao menos):**

| Nível | Método | Quando usar |
|-------|--------|-------------|
| `fatal` | `logger.fatal(...)` | App vai morrer — use em `uncaughtException` |
| `error` | `logger.error(...)` | Erro que afeta o usuário, mas o app continua |
| `warn` | `logger.warn(...)` | Algo inesperado, mas não crítico |
| `info` | `logger.info(...)` | Eventos normais: servidor iniciou, requisição recebida |
| `debug` | `logger.debug(...)` | Informação detalhada para debugging (controlado por `LOG_LEVEL`) |
| `trace` | `logger.trace(...)` | Rastreamento muito detalhado (quase nunca usado) |

**Exemplo de uso — log simples:**

```ts
import logger from '../../core/logger/logger';

logger.info('Server started');
logger.error('Falha ao conectar no banco');
```

**Exemplo de uso — log com contexto (boas práticas!):**

```ts
logger.info({ method: req.method, url: req.url }, 'Incoming request');
logger.error({ error: err, deviceId }, 'GenieACS Error [getDevices]');
logger.warn({ serialNumber, alerts }, 'Monitoring Triggers Fired');
```

**Conceito: Log Estruturado**
- O primeiro argumento é um **objeto de contexto** — campos indexáveis por ferramentas de busca
- A **mensagem** é uma string descritiva para humanos
- Em produção, isso gera: `{"level":30,"time":...,"msg":"Incoming request","method":"GET","url":"/api/cpes"}`
- Ferramentas como **Datadog**, **Elastic APM** ou **Grafana Loki** permitem buscar por `method:GET`

**Como modificar:**

- **Mudar nível mínimo:** defina `LOG_LEVEL=debug` no `.env` para ver logs de debug
- **Adicionar transporte:** adicione um segundo target no Pino (ex: enviar para arquivo ou serviço externo)
- **Customizar formato:** altere as opções do `pino-pretty` no transporte de dev
