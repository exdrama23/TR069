# Treinamento — Backend no estilo do projeto (Vivaju → TR-069)

> Público: qualquer IA ou dev que vá tocar em `Backend/src/`.
> Objetivo: replicar o **jeito do dono do projeto programar**, sem importar
> NestJS/Prisma para um backend Express/Mongoose.
> Referência de estilo (somente leitura):
> `C:\Users\pc_ac\OneDrive\Desktop\Vivaju_backend`.

---

## 1. O princípio central

O dono do projeto programa por **contrato explícito em cada borda**:

- borda HTTP → controller fino, DTO validado, resposta padronizada;
- borda de dados → repository + mapper + seleção explícita de campos;
- borda de erro → exceção tipada, filtro/handler central;
- borda de serviço externo → provider/adapter com timeout e resiliência;
- borda de processo longo → fila com `jobId`, nunca request bloqueada.

O código do Vivaju é organizado por **domínio**, com camadas curtas e nomes
previsíveis. Não é "clean architecture de livro"; é pragmático e consistente.
O TR-069 já segue a mesma ideia com Express + tsyringe. **Copie a disciplina,
não o framework.**

### 1.1 Tradução direta Vivaju → TR-069

| Vivaju (NestJS/Prisma) | TR-069 (Express/Mongoose) |
|---|---|
| `@Controller("produtos")` | `*.routes.ts` + `applyRoute` |
| `@Get/:id`, `@Post`, `@Body`, `@Query` | `applyRoute(router, "get", "/:id", ...)` |
| `@RequireRoles` / guard | `@RequirePermissions` / `requirePermissions` |
| `ValidationPipe` global | `@Validate(zodSchema, source)` |
| `SuccessResponseInterceptor` | `success` / `created` / `paginated` |
| `ExceptionFilter` | `AppError` + `errorHandler` |
| `@Injectable()` + constructor | `@injectable()` + `@inject` / `container.resolve` |
| `PrismaService` / repository provider | `*.repository.ts` + Mongoose model |
| `*.mapper.ts` | `*.mapper.ts` (ex.: `cpe.mapper.ts`) |
| `*.dto.ts` (class-validator) | `dto/*.schema.ts` (Zod) |
| `@nestjs/swagger` | `*.openapi.ts` + zod-to-openapi |
| `@Throttle` | `@RateLimit({ windowMs, max })` |
| fila (`@nestjs/bullmq`) | BullMQ + `queues/*.worker.ts` |
| JWT guard + `tokenVersion` | `authMiddleware` + `tokenVersion` |

**Não traga:** Prisma, class-validator, RxJS, decorators Nest, `@nestjs/*`,
`setupVSRepo`. O projeto tem stack própria e testada.

---

## 2. Anatomia de um módulo

Todo módulo de negócio deve ter, no mínimo:

```text
modules/<dominio>/
  <dominio>.controller.ts    # handlers finos (estáticos + decorators)
  <dominio>.routes.ts        # só applyRoute (ou rota manual justificada)
  <dominio>.module.ts        # registerSingleton no container
  <dominio>.service.ts       # regra de negócio (ou services/ se crescer)
  <dominio>.repository.ts    # acesso a dados
  <dominio>.model.ts         # schema Mongoose
  dto/<dominio>.schema.ts    # Zod de entrada
  <dominio>.openapi.ts       # documentação viva
```

Se o domínio crescer, quebre em `services/`, `adapters/`, `mappers/`, `queues/`
como `cpe/` e `wifi/` já fazem. **Não crie um módulo novo dentro de outro.**

### 2.1 Controller

- Métodos **estáticos** (`static async list`), decorados, recebem `Request/Response`.
- Não acessam `Model` nem montam query de banco.
- Não engolem exceção: deixam `AppError` subir para o `asyncHandler`.
- Convertem `req` em input tipado e chamam o service.
- Respondem **somente** pelos helpers de resposta.

```ts
export class UserController {
    @Auth()
    @RequirePermissions(PERMISSIONS.USER_VIEW)
    static async list(_req: Request, res: Response) {
        const users = await UserService.list();
        return success(res, users);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.USER_MANAGE)
    @Validate(createUserSchema, "body")
    static async create(req: Request, res: Response) {
        const data = req.body as CreateUserInput;
        const user = await UserService.create(data);
        return created(res, user);
    }
}
```

Regra prática: se o método do controller passa de ~25 linhas, a regra está no
lugar errado.

### 2.2 Service

- Orquestra: valida invariantes, chama repository/adapter, publica evento.
- Um arquivo por responsabilidade quando crescer (`cpe/services/cpe-query`,
  `cpe-command`, `diagnostic`, `discovery`, `location`).
- Métodos privados pequenos, com nome que diz o que faz (`normalizeAndValidate`,
  `assertExists`).
- Usa `Promise.all` para leituras independentes.
- Lança erro de domínio (`NotFoundError`, `ForbiddenError`, `AppError`), nunca
  retorna `null` silencioso para o controller decidir.

```ts
private assertCpeExists<T>(cpe: T): asserts cpe is NonNullable<T> {
    if (!cpe) throw new NotFoundError("CPE");
}
```

### 2.3 Repository

- Único lugar que fala com o banco.
- Recebe filtros já normalizados; devolve entidade/tipo do domínio.
- Seleciona campos explicitamente quando o retorno é público.
- Paginação explícita: `limit`, `skip`, `sort`, `count` separado.
- Não contém regra de negócio, log de auditoria ou resposta HTTP.

### 2.4 Mapper

- Função pura, estática, sem I/O.
- Converte model/raw → DTO/entidade de saída.
- Nunca devolve o documento Mongoose cru (vaza `__v`, campos internos).

### 2.5 DTO/Zod

- Um schema por operação (`create`, `update`, `listQuery`).
- `.strict()` quando quiser rejeitar campo extra (evita mass assignment).
- Transformação explícita (`trim`, `toLowerCase`, coerção de número).
- Tipo exportado via `z.infer`, usado no controller.
- Mensagens de validação em português.

```ts
export const listCpeQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
}).strict();
export type ListCpeQuery = z.infer<typeof listCpeQuerySchema>;
```

> **Atenção:** `validate.ts` hoje faz `Object.assign(req, { [source]: parsed })`.
> No Express 5 isso **não substitui `req.query`**. Antes de ligar validação de
> `query`/`params`, corrija para `Object.defineProperty(req, source, { value: parsed, ... })`
> e cubra com teste. Não finja que validou.

---

## 3. Nomenclatura e arquivos

| Item | Regra | Exemplo |
|---|---|---|
| Pasta de domínio | singular, kebab-case | `bulk-action/`, `message-template/` |
| Arquivo | `<dominio>.<papel>.ts` | `cpe.controller.ts` |
| DTO | `dto/<acao>-<dominio>.schema.ts` | `dto/create-user.schema.ts` |
| Classe | PascalCase | `CpeQueryService` |
| Função/variável | camelCase | `resolveDefaultAccessLevelId` |
| Constante | SCREAMING_SNAKE | `READ_ONLY_PERMISSIONS` |
| Permissão | `<recurso>:<ação>` | `cpe:execute` |
| Rota | plural, kebab-case | `/api/bulk-actions` |
| Evento | `<agregado>.<fato>` | `cpe.deleted` |
| Job/fila | `<dominio>-<acao>` | `wifi_config_<id>_<band>` |

- Código/tipos em inglês técnico; domínio e mensagens em português.
- Comentário só quando explica **porquê** (regra de negócio, contorno de bug).
- Sem banner decorativo, sem `console.log`, sem bloco comentado.
- Prettier/ESLint mandam no formato; não reformate arquivo inteiro em PR de feature.

---

## 4. Contrato HTTP

### 4.1 Sucesso

O envelope canônico **deste** projeto é:

```json
{ "success": true, "data": {}, "message": "Operação realizada com sucesso" }
```

com `meta` em listas paginadas:

```json
{ "success": true, "data": [], "message": "Lista recuperada com sucesso",
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }
```

Helpers: `success`, `created`, `paginated`, `noContent`.

> O Vivaju usa `content`/`statusCode`/`timestamp`/`contentCount`. **Não renomeie
> `data` para `content` no TR-069**: o frontend consome `data`. O que se copia é
> a disciplina de envelope único, não o nome do campo. Evolução de contrato exige
> tarefa própria e coordenação com o frontend.

### 4.2 Erro

```json
{ "success": false, "data": null, "message": "Acesso negado",
  "error": { "code": "FORBIDDEN", "details": null } }
```

- `400 VALIDATION_ERROR` — Zod/entrada inválida.
- `401 AUTH_ERROR` — token ausente/inválido/expirado.
- `403 FORBIDDEN` — autenticado sem permissão.
- `404 NOT_FOUND` — recurso inexistente.
- `422 DATABASE_ERROR` — erro de persistência.
- `429 RATE_LIMIT` — limite.
- `502 GENIE_ACS_ERROR` / `503 DEVICE_OFFLINE` — integração/CPE.
- `500 INTERNAL_ERROR` — inesperado, **sem vazar stack**.

Nunca `res.status(500).json({ error: error.message })` em código novo. Isso vaza
interno e quebra o contrato. Rotas legadas de `wifi`/`firmware` fazem isso hoje;
não propague o padrão — migre quando a tarefa permitir.

### 4.3 Status e assincronismo

- `200` leitura/atualização síncrona.
- `201` criação (`created`).
- `202` aceito para fila; corpo com `jobId` **dentro do envelope**.
- `204` sem corpo (`noContent`) para delete/operação sem retorno.

Se a operação depende do CPE responder (CWMP), ela **não** é síncrona. Responder
`200` com "configurado" antes do CPE confirmar é mentira contratual.

---

## 5. Segurança e RBAC

### 5.1 Pipeline

`applyRoute` aplica, nesta ordem: auth → CSRF → roles (se houver) → permissões
(se houver) → validação → rate limit → handler.

- Toda rota de negócio: `@RequirePermissions(...)`.
- Rota pública: `@Auth(false)`, de forma explícita e justificada.
- Rota manual (multipart, webhook, streaming): `authMiddleware` +
  `requirePermissions(...)` + `csrfMiddleware` quando mutável.
- Webhook: `webhookSecret` **fail-closed** (sem segredo configurado = recusa) e
  comparação em tempo constante. Nunca `if (secret && header !== secret)`.

### 5.2 Permissões

- Catálogo único em `core/middleware/permissions.ts`.
- `*` = tudo; `<recurso>:*` = todas as ações do recurso.
- `hasEveryPermission` exige **todas** as permissões listadas.
- Novo recurso → adicionar ao catálogo, ao token, à rota e aos níveis de seed.
- Typo em permissão nega acesso silenciosamente. Ao criar, teste o caminho 200 e
  o 403.

### 5.3 Token e sessão

Payload do access token: `sub`, `emailHash`, `tokenVersion`, `role`, `roleId`,
`sessionId`, `permissions: string[]`.

- Token novo carrega `permissions`.
- Token antigo sem a claim → `authMiddleware` busca `AccessLevel` por `roleId`
  (uma leitura Mongo por request). Fallback é ponte, não destino.
- **Dívida conhecida:** mudar `accessLevelId`, `isActive` ou senha não incrementa
  `tokenVersion`; `isActive` não é checado por request. Não "resolva" isso de
  passagem num PR de feature — é tarefa de ciclo de vida de acesso.
- **Dívida conhecida:** `updateUserSchema` aceita `accessLevelId`; quem tem
  `user:manage` pode se promover. Tarefa separada.

### 5.4 Segredos

- Segredo só em `.env` e no schema Zod (`env.config.ts`).
- Código usa `env.*`, não `process.env.*` (exceto bootstrap/infra legada).
- Nunca logar senha, token, `KeyPassphrase`, `parameterValues` sensíveis.
  O `audit.subscriber` tem `sanitizeParams`; use-o.

---

## 6. Dados

- Mongo é fonte de verdade para usuários, CPEs, templates, firmwares, backups,
  credenciais, perfis, serviços e auditoria.
- Timescale (Postgres) é série temporal (latência, perda, sinal, tráfego).
- Redis é cache, `tokenVersion`, rate limit e BullMQ.
- Toda env de banco/porta entra em `env.config.ts`. **Hoje `PG_PORT` não está lá**
  e `pg.ts` cai em `5435` quando ausente — dívida P0; não replique o padrão.
- Índices: `timestamp`, `action+timestamp`, `deviceId+timestamp` já existem em
  auditoria; novo campo filtrável precisa de índice pensado para a query real.
- Lista grande **sempre** paginada. `/cpes` hoje devolve tudo — não copie.
- Operação multi-documento sensível precisa de ordem/atomicidade explícita;
  `create` + `update` soltos podem deixar estado parcial.

---

## 7. Filas (BullMQ)

- Rota só enfileira e responde `202 { jobId }`.
- Worker em `queues/*.worker.ts`, registrado em `workers.ts`.
- Job precisa ser **idempotente**: retry não pode duplicar efeito.
- Nome do job estável e rastreável (`wifi_config_<id>_<band>`).
- Estado consultável por endpoint (`GET .../job/:jobId`).
- Erro do worker: registrar com contexto (`jobId`, `deviceId`), não engolir.
- Limite de concorrência é proteção do ACS, não detalhe de performance.

---

## 8. Integrações externas

### 8.1 GenieACS

- Código novo usa **`GenieNbiAdapter`** (`integrations/genieacs/genie-nbi.adapter.ts`).
  `genieacs.service.ts` é legado/estático; não crie terceiro cliente.
- Adapter já tem CircuitBreaker (5 falhas/30s/3 half-open), retry e timeout 30s.
  Não duplique retry no service.
- NBI é **assíncrono**: `POST /devices/{id}/tasks` apenas enfileira a task. O CPE
  só executa no próximo Inform. Não trate 200 do NBI como "aplicado".
- Task inválida/negada aparece em `_faults` do device. Consulte.
- Paths de escrita passam por `genie-task.factory.ts`: bloqueia
  `Device.DeviceInfo.*`, `ManagementServer.*`, `Users.*`, `X_*`, `VoiceService.*`;
  só permite Wi-Fi, diagnostics, Ethernet e Hosts. **Não contorne a allowlist.**

### 8.2 IXC / webhooks

- Token/segredo em env; falha fechada.
- Rate limit por rota.
- Payload validado por Zod antes de qualquer efeito.
- Chamada externa com timeout; sem retry cego em operação não idempotente.

### 8.3 Resiliência

- Timeout explícito sempre.
- Retry só em erro transitório (5xx, timeout, conexão), com backoff + jitter.
- Circuit breaker para proteger o ACS de tempestade.
- Log com `deviceId`/`jobId`/operação, sem PII/segredo.

---

## 9. Eventos e auditoria

- Ação de negócio publica no `eventBus` (`cpe.created`, `cpe.deleted`,
  `wifi.configured`, `rpc.executed`, `audit.log`).
- Subscriber de auditoria persiste **fora** do caminho da request.
- Subscriber não pode derrubar o fluxo; mas também não pode perder registro em
  silêncio. Hoje ele loga e segue — e o enum de `status` não aceita
  `"Parcial (somente MongoDB)"`, o que gera `ValidationError` não persistido.
  **Bug conhecido (P0).**
- Código novo não chama `AuditLog.create` direto; publica evento.
- 63 chamadas diretas em 28 arquivos são dívida de consolidação, não exemplo.

---

## 10. Testes

- Jest + ESM (`NODE_OPTIONS=--experimental-vm-modules`).
- Spec ao lado do código (`*.spec.ts`) ou em `__tests__/` quando o módulo já usa.
- Teste puro > teste com mock. Extraia a regra para função pura e teste sem rede.
- Rota: `supertest` no app, cobrindo 401/403/400/200 e envelope.
- Integração real (Mongo/Redis/Timescale/GenieACS) é suíte separada.
- Não aumente `coverageThreshold` artificialmente; não apague teste legado para
  o CI ficar verde.
- Nome do teste descreve comportamento, não implementação.

Suíte atual (30/11/2026): 306 passed, 31 skipped, 1 failed
(`src/tests/integration.test.ts` exige GenieACS em `127.0.0.1:7557`).

---

## 11. Receitas

### 11.1 Nova rota protegida

1. Schema Zod em `dto/`.
2. Método no controller com `@Auth()` + `@RequirePermissions(...)` +
   `@Validate(schema, source)`.
3. `applyRoute` em `*.routes.ts`.
4. Permissão no catálogo (se nova) e no seed/nível.
5. OpenAPI no `*.openapi.ts`.
6. Teste de 200 + 403 + 400.

### 11.2 Nova permissão

1. `PERMISSIONS.<RECURSO>_<ACAO>` em `permissions.ts`.
2. Aplicar na rota.
3. Incluir no nível correto (`seed.ts` / `AccessLevel`).
4. Testar `hasPermission` com `*`, `recurso:*`, exata e ausente.

### 11.3 Nova fila

1. `queues/<nome>.queue.ts` com nome estável e opções de retry/backoff.
2. `queues/<nome>.worker.ts` idempotente.
3. Registrar em `workers.ts`.
4. Rota enfileira e devolve `202` com `jobId` no envelope.
5. Endpoint de status do job.
6. Teste do worker com dependência mockada na borda.

### 11.4 Nova integração

1. Adapter em `integrations/<fornecedor>/`.
2. Timeout + retry + breaker.
3. Tipos de request/response explícitos; nada de `any`.
4. Erro traduzido para `AppError` (`502`/`503`).
5. Segredo em env + schema.
6. Teste com stub HTTP (não bater no fornecedor real).

### 11.5 Novo módulo

Copie a estrutura de um módulo pequeno e coerente (`profile` ou `file`), registre
no container, monte em `app.ts`, adicione OpenAPI e permissões. Não invente
framework paralelo.

---

## 12. Anti-padrões (errado → certo)

| Errado | Certo |
|---|---|
| `res.status(500).json({ error: e.message })` | `throw new AppError(...)` / `next(e)` |
| `Model.find()` no controller | `repository.list()` |
| `any` para "resolver" tipo | tipo real ou `unknown` + narrowing |
| `accessLevelId` vindo do cliente no registro | servidor resolve nível padrão |
| `if (secret && ...)` em webhook | falha fechada + `timingSafeEqual` |
| `await` de CWMP dentro da request | fila + `202 jobId` |
| segundo cliente GenieACS | usar `GenieNbiAdapter` |
| `Object.assign(req, { query })` | `Object.defineProperty` |
| lista sem `limit` | paginação validada |
| refactor + feature no mesmo commit | commits separados |
| `console.log` | `logger.info/warn/error` com contexto |
| deletar teste para CI passar | corrigir teste/import |

---

## 13. Rubrica de review (0–2 por item)

1. **Contrato**: rota protegida, validada, envelope e status corretos.
2. **Camadas**: controller fino, service com regra, repository com dados.
3. **Tipos**: sem `any` novo; DTO inferido; retorno explícito.
4. **Erro**: exceção tipada; sem vazamento; log com contexto.
5. **Dados**: paginação, seleção de campos, índice, atomicidade.
6. **Assíncrono**: fila idempotente, `jobId`, worker registrado.
7. **Integração**: adapter único, timeout/retry/breaker, sem retry duplicado.
8. **Segurança**: permissão, CSRF, segredo fail-closed, sanitização de log.
9. **Testes**: comportamento coberto; 403/400 incluídos.
10. **Higiene**: nomes, escopo do commit, docs, sem código morto.

**Aprovar:** ≥ 16/20 e nenhum 0 nos itens 1, 8 ou 9.
**Reprovar:** qualquer 0 em contrato, segurança ou teste.

---

## 14. Commits

Formato observado no histórico:

```text
feat(rbac): adiciona permissao granular por rota
fix(audit): corrige enum de status parcial
refactor(cpe): extrai mapper puro com spec
test(auth): cobre claim de permissoes no login
chore(ci): alinha node 24 e postgres 15
docs: atualiza padrao de resposta
```

- Um assunto, um commit. Refactor separado de comportamento.
- Corpo explica **por que**, não repete o diff.
- Sem acento no assunto (padrão do repositório), sem ponto final.
- Nunca commitar `opencode.json`, versão de stub ou comentário removido junto com
  feature — isso é ruído e deve ir em commit próprio ou ser descartado.

---

## 15. Checklist antes de dizer "pronto"

- [ ] Li o módulo vizinho e segui o padrão existente.
- [ ] `tsc -p tsconfig.build.json` = 0.
- [ ] ESLint = 0 nos arquivos tocados.
- [ ] Testes verdes; novo comportamento coberto.
- [ ] Rota com permissão, validação, envelope e OpenAPI.
- [ ] Sem `any`, segredo, log sensível, código morto.
- [ ] Diff revisado; commits atômicos.
- [ ] Se o comportamento mudou, docs/`project.md` atualizados.
