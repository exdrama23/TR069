# src/core/utils/

Utilitários compartilhados que não pertencem a nenhum módulo específico. Aqui estão as **classes de erro** padronizadas, **helpers de resposta HTTP** e um **sanitizador de query params**.

---

## Arquivos

### `errorClasses.ts`

**Propósito:** Hierarquia de classes de erro que garante respostas de erro consistentes em toda a API. Todos os erros são capturados pelo `errorHandler` e retornados no mesmo formato JSON.

**Classe base:**

```ts
export class AppError extends Error {
  public readonly statusCode: number;   // HTTP status code
  public readonly code: string;         // Código interno (ex: 'NOT_FOUND')
  public readonly details?: unknown;    // Detalhes adicionais (ex: issues de validação)

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown)
}
```

**Classes especializadas (todas estendem `AppError`):**

| Classe | Construtor | Status | Code | Quando usar |
|--------|------------|--------|------|-------------|
| `NotFoundError(entity?)` | `'Dispositivo'` → `"Dispositivo não encontrado(a)"` | 404 | `NOT_FOUND` | Recurso não existe |
| `ValidationError(message?, details?)` | `'Dados inválidos'` | 400 | `VALIDATION_ERROR` | Dados de entrada inválidos |
| `ValidationError.fromZod(error)` | Recebe `ZodError`, extrai issues | 400 | `VALIDATION_ERROR` | A partir de erro Zod |
| `AuthError(message?)` | `'Não autorizado'` | 401 | `AUTH_ERROR` | Credenciais inválidas |
| `ForbiddenError(message?)` | `'Acesso negado'` | 403 | `FORBIDDEN` | Sem permissão |
| `GenieAcsError(message, deviceId?, statusCode?)` | `'GenieACS: ...'` | 502 | `GENIE_ACS_ERROR` | Erro na integração GenieACS |
| `DeviceOfflineError(deviceId)` | `'Dispositivo {id} está offline'` | 503 | `DEVICE_OFFLINE` | CPE inacessível |
| `DatabaseError(message?)` | `'Erro no banco de dados'` | 422 | `DATABASE_ERROR` | Erro de banco |
| `RateLimitError(retryAfterMs?)` | `'Muitas requisições'` | 429 | `RATE_LIMIT` | Rate limit excedido |

**Exemplo de uso:**

```ts
// No service:
if (!device) throw new NotFoundError('Dispositivo');
if (!user) throw new AuthError('Credenciais inválidas');

// Com detalhes:
throw new ValidationError('Dados inválidos', { campo: 'email', erro: 'formato inválido' });
```

**Conceito: Herança de erro**
- Cada tipo de erro carrega seu `statusCode` e `code` embutidos
- O `errorHandler` usa `instanceof` para identificar o tipo e responder adequadamente
- Facilita testes: `expect(() => service.buscar('id_invalido')).toThrow(NotFoundError)`

---

### `response.ts`

**Propósito:** Helpers para enviar respostas HTTP **padronizadas** em toda a API. Todas as respostas seguem o mesmo formato JSON, facilitando o tratamento no frontend.

**Interfaces de resposta:**

```ts
interface ApiResponse<T = unknown> {
  success: boolean;     // true para sucesso, false para erro
  data: T;              // Dados da resposta (ou null em erro)
  message: string;      // Mensagem legível
  error?: unknown;      // Presente apenas em respostas de erro
}

interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    page: number;       // Página atual
    limit: number;      // Itens por página
    total: number;      // Total de itens
    totalPages: number; // Total de páginas
  };
}
```

**Funções exportadas:**

| Função | Parâmetros | Status | Descrição |
|--------|------------|--------|-----------|
| `success(res, data, message?)` | `data`, `'Operação realizada com sucesso'` | 200 | Resposta de sucesso |
| `created(res, data, message?)` | `data`, `'Recurso criado com sucesso'` | 201 | Recurso criado |
| `noContent(res)` | — | 204 | Sem conteúdo (DELETE bem-sucedido) |
| `paginated(res, data, total, page, limit, message?)` | `data[]`, `total`, `page`, `limit` | 200 | Lista paginada |
| `error(res, message, statusCode?, code?, details?)` | `message`, 500, `'INTERNAL_ERROR'` | variável | Resposta de erro |

**Exemplo de uso:**

```ts
import { success, created, paginated, error } from '../../core/utils/response';

// Sucesso simples
return success(res, { id: '123', name: 'Device' });

// Recurso criado
return created(res, newDevice);

// Lista paginada
return paginated(res, devices, total, page, limit);

// Erro manual (raro — prefira usar AppError e deixar o errorHandler tratar)
return error(res, 'Mensagem', 400, 'MEU_ERRO', { detalhe: '...' });
```

**Formato de sucesso:**
```json
{
  "success": true,
  "data": { "id": "123", "serialNumber": "ABC" },
  "message": "Operação realizada com sucesso"
}
```

**Formato de sucesso paginado:**
```json
{
  "success": true,
  "data": [ ... ],
  "message": "Lista recuperada com sucesso",
  "meta": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 }
}
```

---

### `query.ts`

**Propósito:** Sanitizador de query/params do Express. Previne erros de tipo ao extrair valores de `req.query` ou `req.params`, que no Express 5 podem ser `string | string[] | ParsedQs | ParsedQs[] | undefined`.

**Função exportada:**

| Nome | Parâmetros | Retorno | Descrição |
|------|------------|---------|-----------|
| `qs(v, fallback?)` | `v: unknown`, `fallback: string = ''` | `string` | Extrai string segura de um valor query/param |

**Código:**

```ts
export const qs = (v: unknown, fallback = ''): string => {
  if (typeof v === 'string') return v;
  if (Array.isArray(v) && typeof v[0] === 'string') return v[0];
  return fallback;
};
```

**Exemplo de uso:**

```ts
// Antes (perigoso — req.params.id pode não ser string no Express 5):
const id = req.params.id;

// Depois (seguro):
const id = qs(req.params.id);
if (!id) throw new ValidationError('ID é obrigatório');

// Query params:
const host = qs(req.query.host, '8.8.8.8'); // fallback default
```

---

## Como modificar

- **Criar novo tipo de erro:** estenda `AppError`, defina `statusCode` e `code` fixos, use no service
- **Nova resposta padrão:** adicione função helper em `response.ts` (ex: `accepted()`, `redirect()`)
- **Fix:** se uma resposta está vindo com formato diferente do esperado, verifique se está usando `success()` ou `error()` do response.ts (vs res.json() direto)
- **Fix:** se `req.params.id` está retornando `undefined` ou array, use `qs()` para sanitizar
