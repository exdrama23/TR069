# src/core/config/openapi/

Geração automática de documentação **OpenAPI 3.0.3** (Swagger) a partir de schemas **Zod**. Isso elimina a necessidade de manter uma documentação separada — os schemas Zod são a única fonte da verdade.

---

## Arquivos

### `registry.ts`

**Propósito:** Instância única do `OpenAPIRegistry` da lib `@asteasolutions/zod-to-openapi`. Esse registry acumula todas as definições de rotas, componentes e schemas.

**Variáveis exportadas:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `registry` | `OpenAPIRegistry` | Registry singleton usado por todos os módulos para registrar suas rotas |

**Exemplo de uso:**

```ts
import { registry } from './registry';

registry.registerPath({
  method: 'get',
  path: '/api/cpes',
  summary: 'List all CPEs',
  tags: ['CPE'],
  // ...
});
```

**Conceito: Registry Pattern**
- O registry acumula definições em memória
- No final, o `OpenApiGeneratorV3` processa tudo e gera o JSON OpenAPI completo

---

### `components.ts`

**Propósito:** Registrar componentes globais do OpenAPI — schemas reutilizáveis e esquemas de segurança.

**Variáveis exportadas:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `ErrorResponse` | `ZodObject` | Schema `{ error: string }` para respostas de erro |
| `SuccessMessage` | `ZodObject` | Schema `{ status: string }` para mensagens de sucesso |

**O que este arquivo registra no registry:**

| Componente | Tipo | Descrição |
|------------|------|-----------|
| `Cpe` | Schema | Modelo de CPE (de `cpe-model.schema.ts`) |
| `AuditLog` | Schema | Modelo de log de auditoria |
| `Pagination` | Schema | Schema de paginação reutilizável |
| `bearerAuth` | Security Scheme | Autenticação JWT via Bearer token |
| `/health` | Path | Endpoint de health check |

---

### `index.ts`

**Propósito:** Orquestrador que (1) estende Zod com OpenAPI, (2) importa todos os módulos para registrar suas rotas, (3) gera o documento OpenAPI final.

**Função exportada:**

| Nome | Retorno | Descrição |
|------|---------|-----------|
| `generateOpenApiDoc()` | `OpenAPIObject` | Gera o documento OpenAPI 3.0.3 completo com todas as rotas registradas |

**O que acontece na inicialização:**

```ts
extendZodWithOpenApi(z);        // 1. Habilita metadados OpenAPI nos schemas Zod
import { registry } ...         // 2. Importa o registry singleton
import './components';          // 3. Registra schemas globais

// 4. Importa TODOS os 21 módulos para registrar suas rotas
import { registerCpeRoutes } from '...';
import { registerAuthRoutes } from '...';
// ...

// 5. Executa cada registro
registerCpeRoutes();

// 6. generateOpenApiDoc() monta o JSON final
```

**Variável de servidor:**

```ts
const serverUrl = env.NODE_ENV === 'production'
  ? `https://api.seudominio.com.br`
  : `http://localhost:${env.PORT}`;
```

**Como modificar:**

- **Adicionar nova rota na doc:** crie um arquivo `meu-modulo.openapi.ts` com `registry.registerPath()` e importe no `index.ts`
- **Adicionar schema global:** registre em `components.ts` com `registry.register('Nome', schema)`
- **Mudar URL do servidor:** altere a lógica em `generateOpenApiDoc()`
