# src/core/middleware/

**Middleware** são funções que interceptam requisições HTTP antes delas chegarem ao controller. Este diretório contém o coração do pipeline Express: autenticação, validação, rate limiting, tratamento de erros e o orquestrador de decorators.

---

## Arquivos

### `applyRoute.ts`

**Propósito:** Função central que **conecta decorators ao Express**. Lê os metadados dos decorators (`@Auth`, `@RateLimit`, `@Roles`, `@Validate`) e monta a pipeline de middlewares **automaticamente**.

**Função exportada:**

| Nome | Parâmetros | Descrição |
|------|------------|-----------|
| `applyRoute(router, method, path, controller, handlerName)` | `router: Router`, `method: HttpMethod`, `path: string`, `controller: Controller`, `handlerName: string` | Registra uma rota no Express com todos os middlewares necessários |

**Tipo `HttpMethod`:** `'get' | 'post' | 'put' | 'patch' | 'delete'`

**Pipeline montada automaticamente:**

```
1. authMiddleware (se @Auth() estiver presente)
2. enforceRoles (se @Roles() estiver presente)
3. validate (se @Validate() estiver presente)
4. rateLimit (se @RateLimit() estiver presente)
5. asyncHandler(handler)  ← executa o método do controller
```

**Exemplo de uso:**

```ts
// Em vez de router.get('/', authMiddleware, handler)
applyRoute(router, 'get', '/', asController(CpeController), 'getAll');
// O applyRoute lê os decorators de CpeController.getAll e monta os middlewares
```

**Funções internas:**

| Função | Descrição |
|--------|-----------|
| `buildRateLimiter(config)` | Cria middleware de rate-limit a partir do `RateLimitConfig` |
| `enforceRoles(allowedRoles)` | Cria middleware que verifica se `req.user.accessLevelId` está na lista |

**Conceito: Decorator-based routing**
- Os decorators adicionam metadados via `Reflect.defineMetadata`
- `applyRoute` lê esses metadados com `getRouteConfig` e monta a pipeline
- Separa a **declaração** (decorators no controller) do **registro** (roteamento)

---

### `routeConfig.ts`

**Propósito:** Define os **decorators** que configuram cada rota. Aqui estão os decorators que você usa nos controllers.

**Interfaces de configuração:**

```ts
interface RateLimitConfig {
  windowMs: number;       // Janela de tempo em ms (ex: 15 * 60 * 1000 = 15 min)
  max: number;             // Máximo de requisições na janela
  message?: string;        // Mensagem de erro personalizada
}

interface ValidationConfig {
  schema: ZodTypeAny;      // Schema Zod para validar
  source?: 'body' | 'query' | 'params';  // Onde validar (default: 'body')
}

interface RouteConfig {
  auth?: boolean;          // Se precisa de autenticação (default: true)
  roles?: string[];        // Níveis de acesso permitidos
  rateLimit?: RateLimitConfig;
  validation?: ValidationConfig;
  description?: string;
}
```

**Decorators exportados:**

| Decorator | Parâmetros | Descrição |
|-----------|------------|-----------|
| `@Auth(required?)` | `required?: boolean` (default: `true`) | Exige autenticação JWT. `@Auth(false)` torna a rota pública |
| `@Roles(...roles)` | `roles: string[]` | Restringe a níveis de acesso específicos |
| `@RateLimit(config)` | `config: RateLimitConfig` | Limita requisições por IP |
| `@Validate(schema, source?)` | `schema: ZodTypeAny`, `source?: 'body'\|'query'\|'params'` | Valida dados de entrada com Zod |

**Exemplo de uso nos controllers:**

```ts
@Auth()                                                         // Requer JWT
@Roles('admin', 'supervisor')                                   // Só admin/supervisor
@RateLimit({ windowMs: 60000, max: 10, message: 'Limite: 10/min' })  // Rate limit
@Validate(meuSchema, 'body')                                    // Valida body
static async minhaRota(req: Request, res: Response) { ... }
```

**Como funciona internamente:**

```ts
const ROUTE_CONFIG_KEY = Symbol('route:config');

export function Auth(required = true): MethodDecorator {
  return (target, propertyKey) => {
    setRouteConfig(target as object, propertyKey as string, { auth: required });
  };
}
// O decorator salva { auth: true } nos metadados da função
// applyRoute() depois lê com getRouteConfig() e age conforme
```

---

### `auth.ts`

**Propósito:** Middleware de autenticação JWT. Extrai o token do header `Authorization: Bearer <token>`, verifica com `jwt.verify`, e injeta `req.user`.

**Middleware exportado:**

| Nome | Descrição |
|------|-----------|
| `authMiddleware` | Middleware Express que valida JWT e adiciona `req.user` |

**Tipos exportados:**

| Nome | Descrição |
|------|-----------|
| `AuthRequest` | `Request` estendida com `user?: AuthUser` |
| `AuthUser` | Payload do JWT: `{ id, email, accessLevelId, role? }` |

**Fluxo:**

```
1. Pega header Authorization
2. Extrai token após "Bearer "
3. jwt.verify(token, JWT_SECRET)
4. Se válido: req.user = decoded → next()
5. Se inválido: next(AuthError('Token inválido'))
```

**Como está integrado:** O `authMiddleware` é adicionado automaticamente pelo `applyRoute` sempre que `@Auth()` está presente. Você não precisa chamá-lo manualmente nas rotas.

---

### `validate.ts`

**Propósito:** Middleware de validação de dados com Zod. Pode validar `body`, `query` ou `params`.

**Funções exportadas:**

| Nome | Descrição |
|------|-----------|
| `validate(schema, source)` | Middleware que valida `req.body`, `req.query` ou `req.params` com Zod |
| `validatePaginatedQuery(schema)` | Helper para validar query strings de páginas listagem |
| `validateParams(schema)` | Helper para validar parâmetros de URL |

**Funcionamento:**

```ts
export function validate(schema: ZodTypeAny, source = 'body') {
  return (req, res, next) => {
    const parsed = schema.parse(req[source]);  // Valida e transforma
    Object.assign(req, { [source]: parsed });   // Substitui pelos dados validados
    next();
  };
}
```

**Exemplo de saída em caso de erro (400):**
```json
{
  "success": false,
  "data": null,
  "message": "Erro de validação",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "code": "too_small", "path": ["email"], "message": "Email é obrigatório" }
    ]
  }
}
```

---

### `types.ts`

**Propósito:** Tipos compartilhados entre middlewares e controllers.

**Tipos exportados:**

| Nome | Descrição |
|------|-----------|
| `AuthUser` | Payload do JWT estendendo `JwtPayload` |
| `AuthRequest` | `Request` com `user?: AuthUser` |
| `AsyncHandler` | Função `(req, res) => Promise<void>` |
| `Controller` | `Record<string, AsyncHandler>` — objeto com handlers nomeados |

**Função exportada:**

| Nome | Descrição |
|------|-----------|
| `asController(ctrl)` | Helper que converte `any` para `Controller`, permitindo passar classes como controllers |

```ts
// Exemplo: `asController(CpeController)` trata a classe como um dicionário de handlers
```

---

### `asyncHandler.ts`

**Propósito:** Wrapper que captura erros de funções assíncronas e os passa para o Express `next()`. Sem isso, erros em async handlers resultariam em **promises rejeitadas não tratadas** (unhandled rejection).

**Função exportada:**

| Nome | Descrição |
|------|-----------|
| `asyncHandler(fn)` | Envolve uma `AsyncRequestHandler` e chama `catch(next)` |

```ts
export function asyncHandler(fn: AsyncRequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
```

---

### `errorHandler.ts`

**Propósito:** Middleware de erro global (4 parâmetros) que captura **qualquer erro** e retorna uma resposta JSON padronizada.

**Middleware exportado:**

| Nome | Descrição |
|------|-----------|
| `errorHandler` | Middleware de erro Express (4 parâmetros) |

**Hierarquia de tratamento:**

| Tipo de erro | Status | Código | Ação |
|-------------|--------|--------|------|
| `AppError` | `err.statusCode` | `err.code` | Retorna erro estruturado |
| `ZodError` | 400 | `VALIDATION_ERROR` | Converte para ValidationError, retorna detalhes |
| MongooseError/ValidationError | 422 | `DATABASE_ERROR` | Erro de banco |
| JsonWebTokenError/TokenExpiredError | 401 | `AUTH_ERROR` | Token inválido |
| status 429 / RATE_LIMIT | 429 | `RATE_LIMIT` | Muitas requisições |
| **Qualquer outro** | 500 | `INTERNAL_ERROR` | Erro genérico (log do stack trace) |

**Formato da resposta de erro:**
```json
{
  "success": false,
  "data": null,
  "message": "Dispositivo não encontrado(a)",
  "error": { "code": "NOT_FOUND", "details": null }
}
```

---

## Como modificar

- **Criar novo decorator:** adicione a função decorator em `routeConfig.ts` usando `setRouteConfig`, e o tratamento em `applyRoute.ts`
- **Adicionar middleware global:** adicione `app.use(...)` no `index.ts` antes do `errorHandler`
- **Novo tipo de erro:** adicione no `errorHandler.ts` um novo `if (err instanceof ...)` antes do fallback 500
- **Fix:** se uma rota está pública mas deveria ser autenticada, verifique se o decorator `@Auth()` está presente no controller
