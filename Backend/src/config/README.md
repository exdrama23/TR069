# src/config/

Configurações globais da aplicação. Aqui ficam as variáveis de ambiente validadas com **Zod**, garantindo que o app nunca inicie com configurações inválidas.

---

## Arquivos

### `env.config.ts`

**Propósito:** Carregar e validar todas as variáveis de ambiente do arquivo `.env` usando Zod. Se alguma variável obrigatória estiver faltando ou for inválida, o processo **morre** imediatamente com uma mensagem clara.

**Variáveis/constantes exportadas:**

| Nome | Tipo | Obrigatória | Default | Descrição |
|------|------|-------------|---------|-----------|
| `env` | `EnvConfig` (inferido do schema) | ✅ | — | Objeto congelado com todas as variáveis validadas |
| `EnvConfig` | TypeScript type | — | — | Tipo inferido do schema Zod para uso em outros arquivos |

**Campos validados no schema `envSchema`:**

| Campo | Tipo | Default | Descrição |
|-------|------|---------|-----------|
| `NODE_ENV` | `'development' \| 'test' \| 'production'` | `'development'` | Ambiente de execução |
| `PORT` | `number` (1-65535) | `3001` | Porta do servidor Express |
| `CORS_ORIGIN` | `string (URL)` | `'http://localhost:5173'` | Origem permitida para CORS |
| `MONGODB_URI` | `string (URL)` | **—** | URI de conexão com MongoDB |
| `REDIS_HOST` | `string` | `'localhost'` | Host do Redis |
| `REDIS_PORT` | `number` | `6379` | Porta do Redis |
| `PG_HOST` | `string` | `'localhost'` | Host do PostgreSQL/TimescaleDB |
| `PG_DATABASE` | `string` | `'tr069_metrics'` | Nome do banco de métricas |
| `PG_USER` | `string` | `'postgres'` | Usuário do PostgreSQL |
| `PG_PASSWORD` | `string` | `'postgres'` | Senha do PostgreSQL |
| `GENIEACS_URL` | `string (URL)` | **—** | URL base da API NBI do GenieACS |
| `GENIEACS_USER` | `string` | `undefined` | Usuário de autenticação GenieACS (opcional) |
| `GENIEACS_PASS` | `string` | `''` | Senha GenieACS |
| `IXC_URL` | `string (URL)` | **—** | URL base da API IXC Soft |
| `IXC_TOKEN` | `string` (min 1) | **—** | Token de autenticação IXC |
| `IXC_WEBHOOK_SECRET` | `string` (min 1) | **—** | Segredo para validar webhooks do IXC |
| `ZABBIX_URL` | `string (URL)` | `undefined` | URL da API Zabbix (opcional) |
| `ZABBIX_USER` | `string` | `undefined` | Usuário Zabbix (opcional) |
| `ZABBIX_PASS` | `string` | `undefined` | Senha Zabbix (opcional) |
| `ZABBIX_SERVER` | `string` | `'localhost'` | Host do Zabbix trapper |
| `ZABBIX_PORT` | `number` | `10051` | Porta do Zabbix trapper |
| `JWT_SECRET` | `string` (min 32) | **—** | Chave secreta para assinar tokens JWT |

**Funções/classes exportadas:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `env` | `const` | Objeto imutável com todas as variáveis validadas e tipadas |

**Exemplo de uso:**

```ts
import { env } from './config/env.config';

// Uso direto — sempre tipado e validado
const port = env.PORT;              // number, sempre existe
const mongoUri = env.MONGODB_URI;   // string, nunca undefined
const isProd = env.NODE_ENV === 'production';
```

**Como funciona:**

```ts
const parsed = envSchema.safeParse(process.env); // safeParse não joga erro
if (!parsed.success) {
  // Se falhou: loga os erros e mata o processo com exit code 1
  process.exit(1);
}
export const env = parsed.data; // dados 100% confiáveis
```

**Conceito de programação: Schema-Driven Validation**
- O schema Zod é a **fonte única da verdade** para tipos e defaults
- `z.coerce.number()` converte strings do `.env` para número automaticamente
- `z.infer<typeof envSchema>` gera o TypeScript type automaticamente — sem duplicação
- `safeParse` em vez de `parse` permite tratamento personalizado do erro

**Como modificar:**

- **Adicionar nova variável:** adicione o campo no `envSchema`, coloque no `.env`, e use `env.NOVO_CAMPO`
- **Tornar opcional:** use `.default('valor')` ou `.optional()`
- **Mudar tipo:** altere o validador Zod (ex: `z.coerce.boolean()`)
- **Fix:** se o app não sobe com erro de env, verifique se a variável está no `.env` e corresponde ao schema
