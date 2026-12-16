# Relatório Técnico — Sistema TR-069

> Diagnóstico arquitetural, implementação do RBAC por permissões, auditoria de cobertura
> e plano de estabilização.
> Data: 30/11/2026 · Branch: `refactor/alinhamento`

---

## 1. Veredito executivo

A base continua **boa e acima da média** para um sistema herdado: 22 módulos coesos, TypeScript estrito, DI, EventBus, filas, OpenAPI e testes unitários verdes. O gargalo segue sendo a **última milha de produção** — mas o maior risco original foi resolvido.

**O que mudou desde o diagnóstico de 27/11/2026:**

- **RBAC implementado e aplicado** em todas as rotas de negócio (antes: autorização inexistente).
- **CSRF adicionado** às rotas mutáveis de wifi, firmware e preview de CSV.
- **Webhooks com falha fechada** e comparação de segredo em tempo constante.
- **Registro público blindado**: não aceita mais `accessLevelId` e cria usuário somente leitura.
- **Auditoria de cobertura concluída**: 100 rotas no pipeline, 83 com permissão, 16 de autoatendimento, 7 fora do pipeline.

| Área | Estado | Risco |
|---|---|---|
| Arquitetura / organização | Boa (monolito modular consistente) | Baixo |
| Tipagem e build de produção | Compila limpo | Baixo |
| Testes unitários | 306 passam / 31 skipped | Médio (cobertura real baixa) |
| Autorização (RBAC) | **Implementada por permissão (`recurso:ação`)** | Baixo |
| CSRF | Presente nos mutáveis, inclusive wifi/firmware | Baixo |
| Webhooks | Segredo obrigatório, falha fechada | Baixo |
| Contratos HTTP | Envelope em 90 pontos, cru em 64 | Médio |
| Validação de entrada | Só `body`; `query`/`params` não aplicados | **Alto** |
| Auditoria | Enum `"Parcial"` + mapeamento explícito (corrigido) | Baixo |
| Seed | Senhas fixas (não corrigido) | **Alto** |
| TimescaleDB | Fallback para porta de teste (não corrigido) | **Alto** |
| CI/CD | `tsc --noEmit` falha; versões divergentes (não corrigido) | **Alto** |

**Resposta direta:** o bloqueador crítico de autorização foi eliminado. Ainda **não está pronto para produção** por causa dos itens de infraestrutura/seed/CI listados acima — estimativa de **1 a 2 sprints**, sendo os P0 restantes de baixo esforço e alto impacto.

---

## 2. Projetos de referência analisados

Dois repositórios externos foram usados como base de estudo, **somente leitura**:

| Projeto | Papel | O que foi aproveitado |
|---|---|---|
| `oktopus-main` | Base funcional do sistema TR-069 (serviços `acs`, `bulkdata`, `controller`, `mtp`) | Estrutura de domínio, fluxo ACS/NBI e organização dos módulos. Não possui RBAC próprio implementado. **Não foi modificado.** |
| `Vivaju_backend` | Referência de estilo e de autenticação (NestJS + Prisma + guard de roles) | Formato do payload do access token (`sub`, `emailHash`, `tokenVersion`, `role`, `roleId`, `sessionId`), padrão de guard/verificação de acesso e o formato do erro 403 (`Acesso negado` / `ACCESS_DENIED`). |

### O que foi adotado do Vivaju

- O payload do JWT do TR-069 já era derivado do Vivaju; foi **estendido** com a claim `permissions: string[]`.
- O padrão de verificação “rota sem exigência libera qualquer autenticado” foi mantido para `@Roles`, mas o RBAC novo é **fail-closed** nas rotas decoradas: sem permissão, 403.
- O formato de erro 403 foi preservado e padronizado em `AppError("Acesso negado", 403, "FORBIDDEN")`.

### Onde o TR-069 divergiu (conscientemente)

- O Vivaju autoriza apenas por **role** (enum). O TR-069 passou a autorizar por **permissão granular**, mantendo `@Roles` para compatibilidade.
- O RBAC do TR-069 vive no pipeline `applyRoute` (Express), não em guard de framework, e é assinado no token com fallback no Mongo para tokens antigos.
- Nenhuma alteração foi feita no frontend nem nos projetos de referência, conforme restrição.

---

## 3. Inventário técnico

**Monorepo pnpm** com dois pacotes.

| Camada | Stack |
|---|---|
| Backend | Node 24, Express 5, TypeScript ESM, tsyringe, Mongoose 9 (Mongo), `pg` (TimescaleDB), BullMQ + ioredis, Zod, pino, socket.io, prom-client, swagger-jsdoc |
| Frontend | React 19, Vite 8, React Router 7, TanStack Query 5, Tailwind 4, axios, recharts/Highcharts/Leaflet/Monaco |
| Infra | Docker multi-stage (node:24-alpine), Mongo, TimescaleDB, Redis, Nginx (prod), GenieACS externo |

**LOC medidos:** `Backend/src` 21.601 + `frontend/src` 15.987 = **37.588** linhas TS/TSX. Os “79 mil” incluem `dist/`, artefatos de build, docs e coverage — não é código-fonte.

**Módulos backend (22):** audit, auth, backup, bulk-action, cpe, credential, csv-import, file, firmware, map, message-template, monitoring, notification, profile, provisioning, service, settings, status, template, user, webhook, wifi.

**Padrão dominante por módulo:** `*.controller.ts` (classe, métodos estáticos, decorators) → `*.routes.ts` (usa `applyRoute`) → `*.module.ts` (registerSingleton) → `*.repository.ts` → `*.model.ts` → `*.openapi.ts` → `dto/*.schema.ts`. 20 dos 22 módulos têm OpenAPI.

---

## 4. Arquitetura real

Monolito modular em camadas, com fluxo de request bem definido:

```
app.ts
 └─ helmet, CORS, rate limit global, cookie-parser
     └─ router do módulo
         └─ applyRoute(handler, { auth, csrf, roles, permissions, validate, rateLimit })
             ├─ authMiddleware (JWT HS256 + tokenVersion via Redis/Mongo)
             ├─ csrfMiddleware (double-submit HMAC)
             ├─ role check          ← mantido, sem usos hoje
             ├─ permission check    ← NOVO: @RequirePermissions / requirePermissions
             ├─ validate(source)    ← só body na prática
             └─ rate limit por rota
                 └─ Controller → Service → Repository → Model
                                      ├─ EventBus → audit/socket subscribers
                                      └─ BullMQ (backup, bulk-action, provisioning)
```

**O que está bem resolvido:**

- Pipeline único de rota (`applyRoute`) com **100 declarações** padronizadas.
- RBAC centralizado: uma rota sem `@RequirePermissions` não herda permissão por acidente; rotas manuais usam `requirePermissions`.
- Revogação de sessão via `tokenVersion` com cache Redis e fallback Mongo.
- CSRF double-submit com HMAC e comparação em tempo constante.
- Envelope de resposta (`success`, `created`, `paginated`) e classes de erro centralizadas.
- Separação de filas/workers do caminho HTTP.
- OpenAPI como documentação viva por módulo.

**Onde a arquitetura ainda vaza:**

- Entidades de domínio **são** schemas Mongoose (`cpe.model.ts`, `user.model.ts`).
- Serviços estáticos (`UserService`, `SettingsService`, `AuditService`) instanciam repositórios no module scope, enquanto `cpe` usa `container.resolve`. Dois estilos de DI convivendo.
- Regras de negócio aparecem em controllers (ex.: payload RPC, tratamento de erro do GenieACS).
- Integrações externas duplicadas (ver 7.2).

---

## 5. RBAC por permissões — implementado

### 5.1 Modelo

Permissões no formato `<recurso>:<ação>`, armazenadas em `AccessLevel.permissions` (Mongo) e assinadas no access token.

- `*` concede tudo (nível **Administrador**).
- `<recurso>:*` concede todas as ações do recurso.
- `hasPermission()` / `hasEveryPermission()` fazem o match, incluindo curingas.

Catálogo (`Backend/src/core/middleware/permissions.ts`):

| Recurso | Permissões |
|---|---|
| audit | `audit:view` |
| backup | `backup:view`, `backup:manage` |
| bulk-action | `bulk-action:view`, `bulk-action:manage` |
| cpe | `cpe:view`, `cpe:manage`, `cpe:execute` |
| credential | `credential:view`, `credential:manage` |
| csv-import | `csv-import:view`, `csv-import:manage` |
| file | `file:view`, `file:manage` |
| firmware | `firmware:view`, `firmware:manage` |
| map | `map:view` |
| message-template | `message-template:view`, `message-template:manage` |
| monitoring | `monitoring:view` |
| profile | `profile:view`, `profile:manage` |
| provisioning | `provisioning:view`, `provisioning:manage` |
| service | `service:view`, `service:manage`, `service:execute` |
| settings | `settings:view`, `settings:manage` |
| status | `status:view` |
| template | `template:view`, `template:manage` |
| user | `user:view`, `user:manage` |
| wifi | `wifi:view`, `wifi:manage` |

### 5.2 Enforcement

- `@RequirePermissions(...)` em `routeConfig.ts`; o `applyRoute` avalia antes do handler e retorna 403 padronizado.
- `requirePermissions(...)` exportado para rotas manuais (wifi, upload de firmware, preview CSV).
- `@Auth(false)` continua isentando rotas públicas.
- `@Roles` permanece implementado, porém **sem usos** (compatibilidade; o RBAC granular o substitui).

### 5.3 Token e sessão

- `permissions: string[]` adicionada ao `AccessTokenPayload` e emitida no login, refresh e verificação de MFA.
- `authMiddleware` usa a claim assinada; para tokens antigos sem `permissions`, resolve o nível no Mongo via `roleId` (fallback por request).
- `/auth/me`, login e refresh devolvem o `accessLevel` com `permissions` para o cliente.

### 5.4 Registro e níveis

- `accessLevelId` removido do schema/controller/service de registro — o cliente não escolhe mais o próprio nível.
- `resolveDefaultAccessLevelId()` cria (idempotente) o nível **Operador** com permissões somente leitura: `status:view`, `cpe:view`, `wifi:view`, `monitoring:view`, `map:view`.
- `seed.ts` garante **Administrador** com `*` (corrige registro existente sem permissões) e Operador idempotente.
- Não existe endpoint de CRUD de `AccessLevel`; hoje os níveis são gerenciados por seed/banco. `GET /users/levels` (exige `user:view`) apenas lista.

### 5.5 Cobertura auditada

| Grupo | Quantidade | Situação |
|---|---|---|
| Rotas em `applyRoute` | 100 | — |
| Com `@RequirePermissions` | 83 | Cobertas |
| Autoatendimento/públicas `/auth/*` | 16 | Intencional (`@Auth()` ou `@Auth(false)`) |
| `GET /status` | 1 | Público intencional |
| Rotas manuais fora do pipeline | 7 | 5 com RBAC + CSRF; 2 hooks com segredo |

Rotas manuais: `GET/POST /cpes/:id/wifi`, `GET /cpes/:id/wifi/job/:jobId`, upload de firmware, `POST /csv-import/preview`, `POST /provisioning/hook`, `POST /webhook/ixc`.

### 5.6 Testes do RBAC

- `permissions.spec.ts` — 8 testes dos helpers (curingas, múltiplas permissões, array vazio).
- `applyRoute.spec.ts` — 6 testes E2E com supertest, controller decorado, `@Auth(false)` e injeção de usuário.
- `webhookSecret.spec.ts` — 4 testes do segredo compartilhado (correto, incorreto, tamanho diferente, ausência).

---

## 6. Auditoria read-only pós-RBAC

### 6.1 Verificado e aprovado

- Todas as rotas de negócio decoradas: cpe (10), serviços de descoberta/diagnóstico/localização (9), rpc (2), backup (5), bulk-action (3), credential (5), csv-import (3), file (3), firmware (3), map (1), message-template (5), monitoring (4), profile (3), provisioning (4), service (11), settings (4), template (5), user (5), audit (2).
- `findSessions` / `findSessionBySessionId` / `remoteLogoutBySessionId` são escopadas ao próprio usuário (sem vazamento entre contas).
- Registro não aceita `accessLevelId`; novos usuários nascem somente leitura.
- `settings` não armazena segredos (apenas nome, e-mail, tema, intervalo e flags de integração).

### 6.2 Corrigido nesta rodada

**Webhooks com falha aberta (risco alto).** Em `provisioning.routes.ts` e `webhook.routes.ts` a checagem era `if (env.IXC_WEBHOOK_SECRET && secret !== ...)` — se a variável não estivesse definida, o endpoint ficava **totalmente público**.

- Novo helper `Backend/src/core/middleware/webhookSecret.ts`: falha fechada (sem segredo configurado ou sem header → recusa) e comparação com `timingSafeEqual`.
- As duas rotas agora retornam 401 quando o segredo é inválido/ausente.
- `IXC_WEBHOOK_SECRET` já existe em `.env` e `.env.test`; o schema Zod já o exige, então a aplicação não sobe sem ele.

### 6.3 Lacunas conhecidas (não corrigidas — decisão pendente)

1. **Revogação de privilégio atrasada.** `UserService.update` não incrementa `tokenVersion` ao mudar `accessLevelId`, `isActive` ou senha. O `authMiddleware` também não checa `isActive` por request. Resultado: desativar/rebaixar um usuário não invalida tokens ativos; a claim antiga vale até o access token expirar (15 min) e o refresh reemitir.
2. **Escalada dentro de `user:manage`.** `updateUserSchema` aceita `accessLevelId` livremente: quem tem `user:manage` pode promover a si mesmo ou a outro para Administrador. Não há proteção contra remover/rebaixar o último administrador.
3. **Sem CRUD de níveis.** Não há endpoint para criar/editar `AccessLevel.permissions`, e o array não é validado contra o catálogo — um typo nega acesso silenciosamente.
4. **Sem teste automatizado da claim JWT/fallback.** Login, refresh e fallback do token legado não têm cobertura; só os helpers e o pipeline.
5. **Escopo horizontal inexistente.** Permissões são globais: não há restrição por CPE, cliente ou tenant. `credential:view` devolve senha em texto plano (o próprio model admite a dívida) e o seed usa senhas fixas.

---

## 7. Inconsistências remanescentes — com evidência

### 7.1 P0 — bloqueadores de produção

**1. Seed com credenciais hardcoded — corrigido.**

`resolveSeedConfig` exige `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` (mínimo de 12 caracteres), recusa produção sem `ALLOW_SEED_IN_PRODUCTION=true` e não cria mais usuário de teste. `DNS_SERVERS` opcional permite resolver o SRV do Atlas.

**2. Porta do TimescaleDB com fallback de teste — corrigido.**

`PG_PORT` (padrão `5432`, inteiro entre 1 e 65535) e `TIMESCALE_URL` foram declarados no schema Zod de `env.config.ts`. `pg.ts` monta a URL por `resolveTimescaleUrl(env)` sem o fallback `5435`, coberto por `env.config.spec.ts`.

**3. Auditoria perdia registros silenciosamente — corrigido.**

`audit.model.ts` declarava `status` como enum `"Sucesso" | "Falha"`, mas `audit.subscriber.ts` gravava `"Parcial (somente MongoDB)"` → `ValidationError` não persistido. Agora o enum aceita `"Parcial"` (`AuditStatus`), o subscriber usa a função pura `resolveDeleteStatus(genieAcsDeleted)` sem `as any`, e `audit.subscriber.spec.ts` cobre os dois ramos. O `try/catch` já existente continua logando falhas de escrita.

**4. CI vermelho e divergente do runtime.**

- Testes legados corrigidos: `AuthService.test.ts`, `WifiService.test.ts` e `metrics.test.ts` foram reescritos sobre as classes atuais; `RpcService.test.ts` (apenas casos `skip` contra uma API estática removida) foi apagado por estar coberto por `modules/cpe/services/rpc.service.spec.ts`. `tsc --noEmit -p tsconfig.json` sai `0`.
- CI em Node 20 vs projeto Node 24; Postgres 16 vs produção 15.
- CI roda só `src/tests/services`, deixando specs dos módulos fora.

### 7.2 P1 — inconsistências estruturais

- **Validação de `query`/`params` — corrigido.** `applyRoute` aceita múltiplos `@Validate` no mesmo handler e `validate.ts` usa `Object.defineProperty` para `req.query` no Express 5.
- **Paginação ausente em `/cpes`.** `cpe-query.service.ts` retorna a lista inteira.
- **Dois clientes GenieACS concorrentes.** `genieacs.service.ts` (estático/legado) e `genie-nbi.adapter.ts` (DI/NBI), com retries e timeouts próprios.
- **Auditoria por dois caminhos.** 63 `AuditLog.create` diretos em 28 arquivos contra 14 eventos; o subscriber cobre só o caminho de evento.
- **Contrato de resposta divergente.** 90 usos de envelope vs 64 `res.json` crus; `wifi.routes.ts` responde `{ jobId }`/`{ error }` sem envelope.
- **Shims deprecated vivos.** `cpe/rpc.service.ts` e `wifi/wifi.service.ts` existem só para testes antigos; um deles importa método que não existe.
- **Frontend sem camada de dados.** 21 páginas chamam `api.*` direto; só 5 serviços de módulo.
- **Drift de ambiente.** `PORT` default 3001 vs frontend 3005; `packageManager` divergente entre raiz e Backend.

### 7.3 P2 — dívida que cobra juros

- Arquivos gigantes no frontend (`ServiceDefinitionPage.tsx` 639, `CpeListPage.tsx` 586, etc.).
- `coverageThreshold` em 5% lines / 2% functions.
- 126 `any`/`as any` no backend.
- Upload/backup em disco local (quebra com múltiplas réplicas).
- `/metrics` aberto quando `METRICS_TOKEN` não está setado (pré-existente; agora os webhooks não têm mais esse comportamento).
- Mensagens de erro internas vazam em `wifi.routes.ts`.

---

## 8. Ordem de execução e status

### Fase 0 — Estancar (1–2 dias) — **em andamento**

| Arquivo | Ação | Status |
|---|---|---|
| `audit.model.ts` | Enum aceita `"Parcial"`; `AuditStatus` exportado. | ✅ feito |
| `audit.subscriber.ts` | `resolveDeleteStatus` puro, sem `as any`; spec cobrindo os dois ramos. | ✅ feito |
| `infra/database/pg.ts` | Remover fallback `5435`. | feito |
| `config/env.config.ts` | Declarar `PG_PORT` (default 5432) e `TIMESCALE_URL`. | feito |
| `seed.ts` | Guarda de produção, senha via env, remover usuário de teste. | feito |
| Testes legados | Corrigir imports/tipos para `tsc -p tsconfig.json` sair `0`. | feito |
| CI | Node 24, PG 15, rodar todos os specs (hoje Node 20, `pg16`, só `src/tests/services`). | pendente |

### Fase 1 — Segurança (3–5 dias) — **concluída em grande parte**

| Item | Status |
|---|---|
| RBAC por permissões no `applyRoute` + `@RequirePermissions` | ✅ |
| Aplicar permissões em todas as rotas de negócio | ✅ |
| `wifi`/`firmware`/preview CSV com permissão + CSRF | ✅ |
| Middleware comum de webhook secret com tempo constante | ✅ |
| Registro sem `accessLevelId` e nível padrão somente leitura | ✅ |
| Invalidação de tokens ao mudar nível/status/senha | ❌ pendente |
| Restringir atribuição de `accessLevelId` em `user:manage` | ❌ pendente |
| Testes de integração 403 por rota | ⚠️ parcial (pipeline coberto) |

### Fase 2 — Contratos (3–5 dias)

- `validate.ts`: suportar `query`/`params` com `Object.defineProperty` e ligar schemas de `cpe`, `audit`, `monitoring`, `map`.
- Paginação real em `cpe-query.service.ts`.
- Padronizar respostas de `wifi`/`firmware`.

### Fase 3 — Consolidação (1 sprint)

- Um único cliente GenieACS; auditoria 100% via EventBus; remover shims; unificar DI.

### Fase 4 — Frontend (1 sprint, paralelo — fora do escopo atual)

- Camada de serviços por módulo, correção de `useAutomations.ts`, quebra de páginas grandes, alinhamento de portas/docs.

### Fase 5 — Qualidade contínua

- Subir coverage gradualmente; testes de integração no CI; alinhar versões; externalizar uploads/backups.

---

## 9. Arquivos alterados nesta implementação (backend)

**Núcleo do RBAC (novos)**

- `src/core/middleware/permissions.ts`
- `src/core/middleware/permissions.spec.ts`
- `src/core/middleware/applyRoute.spec.ts`
- `src/core/middleware/webhookSecret.ts`
- `src/core/middleware/webhookSecret.spec.ts`

**Núcleo alterado**

- `src/core/middleware/applyRoute.ts`, `routeConfig.ts`, `auth.ts`, `types.ts`

**Auth**

- `auth.controller.ts`, `auth.service.ts`, `dto/auth.schema.ts`
- `entities/access-token-payload.entity.ts`
- `providers/pre-create-usuario.provider.ts`
- `services/auth-session.service.ts`, `auth-mfa.service.ts`, `auth-registration.service.ts`

**Controllers (aplicação das permissões)**

- audit, backup, bulk-action, cpe, credential, csv-import, file, firmware, map, message-template, monitoring, profile, provisioning, service, settings, template, user
- `cpe/diagnostic.service.ts`, `discovery.service.ts`, `location.service.ts`, `rpc.controller.ts`

**Rotas manuais**

- `wifi/wifi.routes.ts`, `firmware/firmware.routes.ts`, `csv-import/csv-import.routes.ts`, `provisioning/provisioning.routes.ts`, `webhook/webhook.routes.ts`

**Seed**

- `src/seed.ts` (Administrador com `*`, Operador idempotente)

**Não alterados:** `frontend/`, `oktopus-main`, `Vivaju_backend`. Alterações pré-existentes em `Backend/src/app.ts`, `tests/test-stubs/package.json` e `opencode.json` não fazem parte deste trabalho.

---

## 10. Como validei

```
Backend  npx tsc --noEmit -p tsconfig.build.json   → exit 0
Backend  pnpm exec tsc --noEmit -p tsconfig.json    → exit 0
Backend  pnpm exec eslint . --max-warnings=0       → exit 0
Backend  pnpm test -- --coverage=false (sem integration.test.ts) → 54 suítes / 420 testes aprovados, 10 skipped
```

Validação em 15/12/2026. `src/tests/integration.test.ts` exige GenieACS, MongoDB, Redis e TimescaleDB ativos e deve ser executado com `pnpm test:integration`.

Contagens por script de leitura: 100 `applyRoute`, 83 rotas com `@RequirePermissions`, 16 rotas de auth, 1 `status` público, 7 rotas manuais, 85 decorators de permissão no total.

**Limitações:**

- MongoDB inacessível neste ambiente (`ECONNREFUSED _mongodb._tcp.tr069cluster...`), então não foi possível inspecionar usuários/níveis reais gravados.
- A suíte de integração completa depende de Mongo/Timescale/Redis/GenieACS de pé.
- O frontend não foi executado nem alterado, conforme a restrição do trabalho.

---

## 11. Opinião final

A estrutura original era competente: `applyRoute`, DI, EventBus e OpenAPI mostram intenção arquitetural clara. O que faltava era **fechamento** — decorators implementados e não usados, subscribers que engolem exceção, schemas escritos e não aplicados.

O RBAC agora está **de fato ligado**, com permissões granulares, claim assinada, fallback para tokens antigos, rotas manuais cobertas e testes do pipeline. O maior ROI restante não é refatorar: é **fechar os três P0 de infraestrutura restantes** (seed, Timescale, CI) — a auditoria já foi corrigida — e resolver as duas lacunas de ciclo de vida de acesso (revogação por `tokenVersion` e limite de atribuição de nível).

Depois disso, sim, vale investir em consolidação de GenieACS e contratos — refatorar antes de estancar seria apenas mover dívida de lugar.
