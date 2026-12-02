# AGENTS.md — Contrato de trabalho para qualquer IA neste repositório

> Leia este arquivo **antes** de editar qualquer coisa. Ele é o ponto de entrada.
> Treinamentos profundos: [`docs/ai/README.md`](docs/ai/README.md).
> Diagnóstico atual do projeto: [`project.md`](project.md).

---

## 1. O que é este projeto

Plataforma de gestão massiva de CPEs (roteadores/ONT) via **TR-069/CWMP**, para ISPs.
O backend Express orquestra o **GenieACS** (NBI REST) e o ERP **IXC**, com MongoDB,
TimescaleDB, Redis/BullMQ e Socket.io. O frontend é React/Vite.

**Referências (somente leitura, nunca editar):**

| Caminho | Papel |
|---|---|
| `C:\Users\pc_ac\OneDrive\Desktop\Vivaju_backend` | **Fonte do estilo de backend do dono do projeto** (NestJS + Prisma). Copie o padrão, não o framework. |
| `C:\Users\pc_ac\OneDrive\Desktop\oktopus-main` | **Referência funcional de TR-069/ACS** (Go: `acs`, `mtp`, `bulkdata`, `controller`). Copie o comportamento de protocolo, não o código. |

Nunca altere, formate ou "melhore" esses dois diretórios. Se precisar de algo deles,
leia e cite o arquivo.

---

## 2. Regras invioláveis

1. **Não misture refatoração com mudança de comportamento** no mesmo commit.
2. **Não enfraqueça segurança para fazer teste passar.** RBAC é *fail-closed*.
3. **Não invente APIs.** Verifique o arquivo real antes de usar um símbolo.
4. **Não edite `frontend/`** sem pedido explícito.
5. **Não commite segredos, `.env`, dumps, `dist/`, `coverage/`, `*.bak`.**
6. **Não use `any`/`as any` novo.** Se precisar, isole e justifique.
7. **Não altere os repositórios de referência** (Vivaju, Oktopus).
8. **Não afirme que algo funciona sem evidência** (comando + saída + data).
9. **Mensagens de erro e domínio em português**; código e tipos em inglês técnico.
10. **Commits em português, conventional commits**, escopo entre parênteses,
    imperativo, sem acento no assunto (padrão do histórico):
    `feat(rbac): exige permissao por rota`, `fix(audit): corrige enum de status`.

---

## 3. Mapa do repositório

```text
Backend/src/
  app.ts              cria o Express (sem side-effect)
  index.ts            bootstrap: DBs → app → workers → listen
  seed.ts             seed (hoje com senhas fixas — dívida P0)
  config/env.config.ts  Zod fail-fast; toda env nova entra aqui
  core/
    middleware/       applyRoute, auth, csrf, validate, routeConfig, permissions,
                      webhookSecret, errorHandler
    utils/            response (envelope), errorClasses, query, crypto, cookie
    events/           EventBus + subscribers (audit, socket)
    di/               tsyringe: container, register, base.repository
    config/openapi/   registry zod-to-openapi
  infra/              mongo, pg, redis, cache, queues, resilience, metrics
  integrations/
    genieacs/         genie-nbi.adapter (DI, resiliente), genieacs.service (legado),
                      genie-task.factory (allowlist de paths CWMP)
    ixc/              ixc.service
  modules/<dominio>/  controller, routes, module, service(s), repository, model,
                      dto/*.schema.ts, *.openapi.ts, queues/
```

22 módulos: audit, auth, backup, bulk-action, cpe, credential, csv-import, file,
firmware, map, message-template, monitoring, notification, profile, provisioning,
service, settings, status, template, user, webhook, wifi.

---

## 4. O padrão que você deve reproduzir

Fluxo de request:

```text
router → applyRoute(controller, handler)
  authMiddleware → csrfMiddleware → [roles] → [permissions] → [validate] → [rateLimit]
    → controller (fino) → service (regra) → repository (dados) → model
        ├─ EventBus → audit/socket
        └─ BullMQ → worker
```

Regras:

- Toda rota nova entra em `*.routes.ts` via `applyRoute`.
- Todo handler de negócio declara `@RequirePermissions(PERMISSIONS.<X>)`.
- Toda mutação tem CSRF (o `applyRoute` já aplica quando `auth !== false`).
- Controller **não** implementa regra de negócio nem chama `Model` direto.
- Service orquestra; repository isola persistência; mapper converte.
- Entrada validada com Zod (`@Validate(schema, "body" | "query" | "params")`).
- Resposta sempre pelo envelope `success` / `created` / `paginated` / `noContent`.
- Erro sempre por `AppError` e subclasses (`NotFoundError`, `ForbiddenError`...).
- Integração externa sempre pelo adapter com CircuitBreaker + retry.
- Ação demorada (CWMP, lote, firmware, backup) vai para fila e responde `202 { jobId }`.

Detalhes e exemplos de código: [`docs/ai/TREINAMENTO_BACKEND.md`](docs/ai/TREINAMENTO_BACKEND.md).

---

## 5. Comandos de verificação (gate mínimo)

Execute em `Backend/`:

```powershell
pnpm exec tsc --noEmit -p tsconfig.build.json   # DEVE sair 0
pnpm exec eslint . --max-warnings=0            # DEVE sair 0
pnpm test -- --coverage=false                  # suíte unitária
```

`pnpm exec tsc --noEmit -p tsconfig.json` (inclui testes legados) **hoje falha**
em 4 arquivos: `src/tests/metrics.test.ts`, `services/AuthService.test.ts`,
`services/RpcService.test.ts`, `services/WifiService.test.ts`. Isso é dívida
conhecida (P0 do `project.md`), não regressão sua. Não "conserte" apagando testes.

Integração real exige Mongo, Redis, Timescale e GenieACS de pé:

```powershell
pnpm test:integration   # em Backend/
```

Infra local (raiz):

```powershell
pnpm infrastructure:up
pnpm dev
```

---

## 6. Definição de pronto (DoD)

Uma tarefa só está pronta quando:

- [ ] `tsc -p tsconfig.build.json` sai 0.
- [ ] ESLint sai 0 nos arquivos tocados (sem `--fix` escondendo regra).
- [ ] Testes existentes continuam verdes; novo comportamento tem teste.
- [ ] Rota nova tem `@RequirePermissions` + validação + envelope.
- [ ] Nenhum segredo, `any` novo, `console.log` ou código morto.
- [ ] `project.md`/docs atualizados se o comportamento mudou.
- [ ] Commit atômico, mensagem no padrão, diff revisado (`git diff`).

---

## 7. Estado atual e próximo passo (30/11/2026)

O RBAC por permissões está implementado e aplicado; CSRF e webhooks foram
endurecidos. O que **bloqueia produção** está na Fase 0 do `project.md`:

| Ordem | Item | Risco | Por que |
|---|---|---|---|
| ~~1~~ ✅ | Auditoria: enum `"Parcial"` + `resolveDeleteStatus` com spec | Baixo | **Feito**: sem perda silenciosa no delete parcial |
| ~~2~~ ✅ | Seed: credenciais via env, bloqueio em produção, sem usuário de teste | Baixo | **Feito**: `resolveSeedConfig` + spec; senha nunca fica no código |
| 3 (próximo) | `PG_PORT` no schema Zod + remover fallback 5435 do `pg.ts` | Médio | Pode impedir boot se o ambiente não declarar a porta |
| 4 | CI: Node 24, PG 15, rodar todos os specs, corrigir 4 testes legados | Médio | Toca versões e testes antigos |

**Recomendação:** o seed agora exige `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`
(≥ 12 caracteres) e recusa produção sem `ALLOW_SEED_IN_PRODUCTION=true`.
O próximo passo é o item 3 (`PG_PORT`), seguido do CI.

---

## 8. Como responder ao usuário

- Diagnóstico primeiro; implementação depois.
- Evidência, não opinião: comando, saída, arquivo:linha.
- Se algo falhar, diga o que falhou e o que você fez a seguir.
- Não peça permissão para ler/verificar. Peça antes de ação destrutiva
  (deletar dados, rodar seed em banco real, push, alterar produção).
- Português do Brasil, direto, sem rodeios.
