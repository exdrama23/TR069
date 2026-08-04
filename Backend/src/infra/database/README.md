# src/infra/database/

Gerenciamento de **conexões com bancos de dados**. O projeto usa dois bancos:
- **MongoDB** (via Mongoose) — dados operacionais (CPEs, usuários, auditoria, templates)
- **PostgreSQL/TimescaleDB** — métricas de dispositivos em série temporal

---

## Arquivos

### `connection.ts`

**Propósito:** Conectar ao MongoDB usando Mongoose. Chamado uma vez na inicialização do servidor (`index.ts:42`).

**Função exportada:**

| Nome | Retorno | Descrição |
|------|---------|-----------|
| `connectDB` | `Promise<void>` | Conecta ao MongoDB usando `env.MONGODB_URI`. Mata o processo se falhar |

**Código:**

```ts
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI);
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`MongoDB Connection Error: ...`);
    process.exit(1);  // Mata o app se não conectar
  }
};
```

**Exemplo de uso** (já integrado no `index.ts`):

```ts
connectDB(); // Conecta na inicialização
```

**Configuração da URI:** `env.MONGODB_URI` (validada por Zod em `config/env.config.ts`)

**Conceito: Fail-fast**
- Se o banco não estiver acessível na inicialização, o app **morre imediatamente**
- Melhor que iniciar e quebrar na primeira requisição (fail-fast)
- Em produção, orquestradores como Docker/Kubernetes reiniciam o container automaticamente

---

### `pg.ts`

**Propósito:** Pool de conexões para **PostgreSQL / TimescaleDB**, usado para armazenar métricas dos dispositivos (sinal óptico, CPU, memória, tráfego).

**Variável exportada:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `metricsPool` | `Pool` (pg) | Pool de conexões PostgreSQL com até 10 conexões simultâneas |

**Configuração:**

```ts
export const metricsPool = new Pool({
  connectionString: process.env.TIMESCALE_URL || `postgresql://${env.PG_USER}:${env.PG_PASSWORD}@${env.PG_HOST}:${port}/${env.PG_DATABASE}`,
  max: 10,                    // Máximo 10 conexões simultâneas
  idleTimeoutMillis: 30000,   // Fecha conexão ociosa após 30s
  connectionTimeoutMillis: 5000, // Timeout de conexão: 5s
});
```

**Tratamento de erro:**

```ts
metricsPool.on('error', (err) => {
  logger.error({ error: err }, 'Unexpected error on idle PostgreSQL client');
});
```

**Exemplo de uso no código (`cpe.service.ts`):**

```ts
import { metricsPool as pool } from '../../infra/database/pg';

const metricResult = await pool.query(
  `SELECT rx_signal_dbm, cpu_usage_pct, mem_usage_pct
   FROM device_metrics
   WHERE serial_number = $1
   ORDER BY time DESC LIMIT 1`,
  [serialNumber]
);
```

**Detalhe importante:** Em ambiente `test`, a porta muda para `5433` para não conflitar com uma instância local:

```ts
const port = env.NODE_ENV === 'test' ? '5433' : '5432';
```

**Conceito: Pool de Conexões**
- Cria um conjunto de conexões reutilizáveis
- Evita overhead de abrir/fechar conexão a cada requisição
- `max: 10` limita o número máximo para não sobrecarregar o banco

---

## Como modificar

- **Trocar URI do MongoDB:** altere `MONGODB_URI` no `.env`
- **Adicionar novo banco:** crie um novo arquivo de conexão (ex: `redis.ts`), importe onde precisar
- **Ajustar pool:** mude `max`, `idleTimeoutMillis` ou `connectionTimeoutMillis` conforme a carga esperada
- **Fix:** se o banco não conecta, verifique (1) se as variáveis de ambiente estão corretas, (2) se o serviço está rodando, (3) se a porta não está bloqueada
- **Fix:** se `metricsPool.query()` está lento, pode ser pool esgotado — aumente `max` ou verifique queries lentas
