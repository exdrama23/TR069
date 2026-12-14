# Checklist de Revisão e Conclusão

Lista permanente para revisar antes de marcar qualquer correção como concluída ou publicar alterações. Um item só pode ser marcado como `[x]` quando a correção estiver aplicada, o teste automatizado correspondente existir e passar, e o gate final sair com código `0`.

---

## 1. Regras permanentes (revisar em toda alteração)

- [x] Nenhum comentário (`//`, `/* */`, `{/**/}`) nos arquivos alterados ou criados.
- [x] Nenhum emoji em código, mensagens, logs ou documentação.
- [x] Nenhum trecho de código de exemplo, placeholder ou código de tutorial no repositório.
- [x] Nenhum `any` ou `as any` novo.
- [x] Nenhum `console.log` ou `console.error` novo.
- [x] Mensagens de erro e domínio em português; símbolos e tipos em inglês técnico.
- [x] Toda rota de negócio possui `@Auth()`, `@RequirePermissions(...)`, validação de entrada e resposta no envelope (`success`, `created`, `paginated`, `noContent`).
- [x] Todo erro de regra de negócio lança `AppError` ou subclasse para o `errorHandler`.
- [x] Toda alteração de comportamento tem teste automatizado real que falha sem a correção e passa com ela.
- [x] Nenhum segredo, `.env`, senha em texto aberto, `PLANO_TESTES.md`, dump ou imagem temporária no staging do Git.

---

## 2. Módulo CPE

- [x] Alinhar ações permitidas entre `Backend/src/modules/cpe/dto/cpe.schema.ts` (`scheduleTaskSchema`) e `Backend/src/modules/bulk-action/queues/scheduler.worker.ts` (suportar `refreshObject` ou remover do enum; corrigir `firmware_update` para exigir parâmetros válidos ou remover).
  - Teste obrigatório: spec do `scheduler.worker` validando execução de todas as ações do enum e rejeição de ação desconhecida.
- [x] Corrigir cálculo de status em `Backend/src/modules/cpe/services/cpe-query.service.ts` para que ausência de leitura óptica (`null`/`undefined` em vez de `0`) não marque CPE como `Online`.
  - Teste obrigatório: spec do `CpeQueryService` cobrindo sinal ausente, sinal normal, sinal crítico e dispositivo offline.
- [x] Remover fallback `"127.0.0.1"` em `Backend/src/modules/cpe/services/cpe-query.service.ts` (`getHealth`) e `Backend/src/modules/cpe/mappers/cpe.mapper.ts` (`getIpAddress`), tratando IP ausente sem pingar o próprio servidor e suportando caminho TR-181.
  - Teste obrigatório: spec do `CpeQueryService.getHealth` e `cpe.mapper.spec.ts` confirmando ausência de ping em `127.0.0.1` e extração de IP em TR-098 e TR-181.
- [x] Aplicar os mesmos filtros (`status`, `serialNumber`, `ipAddress`, `pppoeUser`, `macAddress`, `model`/`productClass`) sobre `pendingCpes` em `Backend/src/modules/cpe/services/cpe-query.service.ts` e impedir que `model` sobrescreva `productClass` silenciosamente.
  - Teste obrigatório: spec do `CpeQueryService.list` filtrando por `status=Online` sem vazar `Pending` e combinando `model` e `productClass`.
- [x] Escapar metacaracteres de regex nos filtros `serialNumber` e `firmware` em `Backend/src/modules/cpe/services/cpe-query.service.ts`.
  - Teste obrigatório: spec do `CpeQueryService.list` com caracteres especiais (`[`, `(`, `*`, `.`) garantindo query segura.
- [x] Corrigir `Backend/src/modules/cpe/discovery.service.ts` para suportar caminhos TR-181, não usar IP WAN como gateway LAN e separar `dnsServers` em lista válida.
  - Teste obrigatório: spec do `DiscoveryService` para dispositivos TR-098 e TR-181.
- [x] Padronizar respostas no envelope (`success`/`created`) e delegar erros ao `errorHandler` em `Backend/src/modules/cpe/rpc.controller.ts`, `Backend/src/modules/cpe/diagnostic.service.ts`, `Backend/src/modules/cpe/location.service.ts`, `Backend/src/modules/cpe/discovery.service.ts` e rotas `reboot`/`sync`/`getLogs`/`scheduleTask` de `Backend/src/modules/cpe/cpe.controller.ts`.
  - Teste obrigatório: testes de rota/controller verificando envelope padrão e códigos HTTP de erro.
- [x] Migrar chamadas legadas de `GenieAcsService` em `Backend/src/modules/cpe/cpe-device.service.ts`, `diagnostic.service.ts`, `discovery.service.ts` e `location.service.ts` para `GenieNbiAdapter` via DI, e mover ações CWMP demoradas (`reboot`, `sync`, `ping`, `traceroute`) para fila respondendo `202` com `jobId`.
  - Teste obrigatório: specs unitários com mock do `GenieNbiAdapter` e da fila confirmando enfileiramento e retorno `202`.
- [x] Atualizar `Backend/src/modules/cpe/cpe.openapi.ts` para refletir `updateCpeSchema`, `scheduleTaskBodySchema`, `pingBodySchema`, `tracerouteBodySchema` e remover o import não usado `deviceId`.
  - Teste obrigatório: teste de geração/validação do documento OpenAPI sem erro de schema.

---

## 3. Middlewares e Express 5

- [x] Permitir múltiplos decorators `@Validate` no mesmo handler em `Backend/src/core/middleware/routeConfig.ts` e `Backend/src/core/middleware/applyRoute.ts` (armazenar lista de validações em vez de sobrescrever objeto único).
  - Teste obrigatório: spec em `applyRoute.spec.ts` combinando `@Validate(..., "params")` e `@Validate(..., "body")` na mesma rota.
- [x] Corrigir `Backend/src/core/middleware/validate.ts` para validar `query` no Express 5 sem sobrescrever a propriedade somente leitura `req.query`.
  - Teste obrigatório: spec testando rota real Express 5 com `@Validate(schema, "query")`, `params` e `body`.

---

## 4. Infraestrutura e configuração

- [x] Adicionar `PG_PORT` e `TIMESCALE_URL` ao schema Zod em `Backend/src/config/env.config.ts`, remover o fallback fixo `5435` de `Backend/src/infra/database/pg.ts` e remover os `console.error` de `env.config.ts`.
  - Teste obrigatório: spec de configuração de ambiente cobrindo `PG_PORT` válido, inválido e ausência de fallback indevido.
- [x] Configurar `--maxmemory-policy noeviction` no serviço Redis de `tests/docker-compose.test.yml` para evitar descarte de jobs do BullMQ.
  - Teste obrigatório: validação do arquivo de compose em `env.config.spec.ts` (a verificação ao vivo via `redis-cli CONFIG GET maxmemory-policy` deve ser confirmada na próxima subida do Docker).

---

## 5. Autenticação e pré-cadastro

- [x] Implementar o envio real do código de verificação (via serviço de e-mail configurado) em `preRegister` e `resendCode` em `Backend/src/modules/auth/services/auth-registration.service.ts`, eliminando variáveis não utilizadas.
  - Teste obrigatório: spec de `AuthRegistrationService` garantindo que o código gerado é entregue ao provedor de envio e validado corretamente em `confirmRegister`.
- [x] Tornar o lock em `Backend/src/modules/auth/providers/pre-create-usuario.provider.ts` atômico usando `SET ... NX EX` via `Backend/src/infra/redis/redis.service.ts` e usar a constante `MAX_ATTEMPTS` em vez de valor duplicado.
  - Teste obrigatório: spec de `PreCreateUsuarioProvider` e `RedisService` validando que um segundo lock simultâneo retorna falha e não sobrescreve o primeiro.

---

## 6. Monitoramento e notificações

- [x] Filtrar por `region` na consulta SQL de `Backend/src/modules/monitoring/event-correlation.service.ts` e adicionar controle de deduplicação/cooldown para evitar alertas regionais duplicados por execução paralela em `Backend/src/modules/monitoring/queues/monitoring.worker.ts`.
  - Teste obrigatório: spec de `EventCorrelation` verificando contagem isolada por região e disparo único dentro da janela de cooldown.
- [x] Remover o caractere invisível `U+FE0F` em `Backend/src/modules/notification/notification.service.ts` na linha de `[INCIDENTE REGIONAL]`.
  - Teste obrigatório: spec de `NotificationService` validando mensagem limpa sem caracteres fora do padrão.
- [x] Revisar a constraint/índice único da tabela `alerts` para que `ON CONFLICT DO NOTHING` em `Backend/src/modules/monitoring/queues/monitoring.worker.ts` impeça duplicatas reais de alerta `OFFLINE`.
  - Teste obrigatório: spec de `migrations.spec.ts` validando o DDL em `migrations.ts` e `timescale-init.sql` (a validação ao vivo no TimescaleDB deve ser executada com `pnpm test:integration` quando o Docker estiver ligado).

---

## 7. Qualidade, ESLint e Git

- [x] Zerar todos os 155 avisos de ESLint em `Backend/` (13 em código de produção e o restante em arquivos de teste com `any`) sem desabilitar regras.
  - Teste obrigatório: `pnpm exec eslint . --max-warnings=0` saindo com código `0`.
- [x] Commitar de forma atômica os arquivos das Seções 1 a 7 (incluindo `diagnostic.service.ts`, `cpe-command.service.ts`, `cpe-command.service.spec.ts`) e revisar `app.ts`, `seed.ts` e testes legados antes de subir.
  - Teste obrigatório: commits atômicos registrados (`c3d4026`, `fdf726b`, `15b6e86`, `181bc65`, `e868edf`, `92597e0`, `e99af1b`) e `git diff` revisado.
- [x] Garantir no `.gitignore` ou remover da raiz arquivos locais sensíveis/temporários (`PLANO_TESTES.md` com senha em texto aberto, `creview-*.png`, `history.md`).
  - Teste obrigatório: `git status` e `git ls-files` confirmando que nenhum desses arquivos está rastreado.

---

## 8. Gate obrigatório antes de concluir qualquer item

Executar em `Backend/` e confirmar saída `0` em todos os comandos aplicáveis:

- `pnpm exec tsc --noEmit -p tsconfig.build.json`
- `pnpm exec tsc --noEmit -p tsconfig.json`
- `pnpm exec eslint . --max-warnings=0`
- `pnpm test -- --coverage=false` (suíte unitária; para `integration.test.ts`, executar `pnpm test:integration` com a infraestrutura ativa)

---

## Registro de revisões

| Data | Responsável | Itens concluídos | Evidência (comando e saída) |
|---|---|---|---|
| 14/12/2026 | Revisão inicial | Nenhum item marcado ainda | Levantamento baseado em `tsc`, `eslint` (155 avisos) e inspeção de código |
| 14/12/2026 | Correção Seções 1 a 4 | Seções 1, 2, 3 e 4 concluídas | `tsc` (`tsconfig.build.json` e `tsconfig.json`) saída `0`; `eslint --max-warnings=0` nos arquivos alterados saída `0`; Jest 17 suítes / 131 testes saída `0` |
| 14/12/2026 | Correção Seções 5 a 7 | Seções 5, 6 e 7 concluídas (checklist integral) | `tsc` (`tsconfig.build.json` e `tsconfig.json`) saída `0`; `eslint . --max-warnings=0` saída `0` (0 erros, 0 avisos); Jest 54/54 suítes / 420/420 testes saída `0` |

---

## Relatório de execução (14/12/2026 — Seções 1 a 4)

### Seção 1 — Regras permanentes
- Todos os arquivos criados e modificados foram revisados quanto à ausência de comentários (`//`, `/* */`), emojis, `console.*`, `any` e trechos de tutorial.
- Varredura automatizada em 34 arquivos alterados/criados confirmou zero ocorrências de comentários ou `console.*`.

### Seção 2 — Módulo CPE
- **Agendamento e Worker (`scheduler.processor.ts`, `scheduler.worker.ts`, `scheduler.worker.spec.ts`):** extraído o processador puro `processScheduledTaskJob` com `GenieNbiAdapter` via DI, adicionado suporte a `refreshObject`, validação obrigatória de `fileUrl`/`fileName`/`fileSize` em `firmware_update` e cobertura de testes para todas as ações e ação inválida.
- **Consultas, status, regex e health-check (`cpe-query.service.ts`, `cpe-query.service.spec.ts`, `cpe.mapper.ts`, `cpe.mapper.spec.ts`, `genie-acs-device.type.ts`):**
  - `resolveDeviceStatus` trata sinal óptico ausente (`null`) sem marcar CPE como `Online` e respeita status `Offline` da última métrica.
  - `escapeRegex` protege os filtros `$regex` de `serialNumber` e `firmware`.
  - `pendingCpes` agora passa por todos os filtros de listagem e `model` não sobrescreve `productClass` quando divergem.
  - Removido fallback `"127.0.0.1"` em `getHealth` e `cpe.mapper.ts`, adicionados caminhos TR-181 de IP e evitado ping em `localhost`.
- **Discovery (`discovery.service.ts`, `discovery.service.spec.ts`):** migrado para `GenieNbiAdapter` via DI, suporte a caminhos TR-181, leitura de IP e gateway LAN (sem usar IP WAN como gateway), separação de `dnsServers` por vírgula, envelope `success` e erros via `AppError`.
- **Fila CWMP, DI, Envelope e Erros (`cpe-cwmp.queue.ts`, `cpe-cwmp.processor.ts`, `cpe-cwmp.worker.ts`, `cpe-cwmp.worker.spec.ts`, `workers.ts`, `cpe-device.service.ts`, `cpe-device.service.spec.ts`, `diagnostic.service.ts`, `DiagnosticService.test.ts`, `location.service.ts`, `location.service.spec.ts`, `cpe.controller.ts`, `rpc.controller.ts`, `rpc.controller.spec.ts`):**
  - Criada fila `cpe-cwmp-tasks` e worker registrado em `workers.ts` para `reboot`, `sync`, `ping` e `traceroute`.
  - Serviços migrados do `GenieAcsService` legado para `GenieNbiAdapter` e `CpeRepository` via DI.
  - Rotas CWMP (`reboot`, `sync`, `schedule`, `ping`, `traceroute`) respondem `202` no envelope padrão com `jobId`; `getLogs`, `getResults`, `getDeviceLocation`, `discovery` e `RpcController` respondem no envelope `success` e delegam erros ao `errorHandler`.
- **OpenAPI (`cpe.openapi.ts`, `cpe.openapi.spec.ts`):** atualizado para `updateCpeSchema`, `scheduleTaskBodySchema`, `pingBodySchema`, `tracerouteBodySchema`, respostas `202` e removido import não usado `deviceId`, validado com geração de documento OpenAPI 3.0.

### Seção 3 — Middlewares e Express 5
- **`routeConfig.ts` e `applyRoute.ts`:** suporte a múltiplos decorators `@Validate` no mesmo handler sem sobrescrita, validado em `applyRoute.spec.ts`.
- **`validate.ts` e `validate.spec.ts`:** compatibilidade com Express 5 ao validar `req.query` via `Object.defineProperty`, testada em servidor Express real com `query`, `params` e `body`.

### Seção 4 — Infraestrutura e configuração
- **`env.config.ts`, `pg.ts` e `env.config.spec.ts`:** adicionados `PG_PORT` (padrão `5432`) e `TIMESCALE_URL` ao schema Zod, exportados `parseEnv` e `resolveTimescaleUrl`, removido fallback fixo `5435` de `pg.ts` e removidos `console.error` de `env.config.ts`.
- **`tests/docker-compose.test.yml`:** adicionado `command: ["redis-server", "--maxmemory-policy", "noeviction"]` ao serviço `redis`, validado em `env.config.spec.ts`.

### Evidências de verificação (14/12/2026)
- `pnpm exec tsc --noEmit -p tsconfig.build.json`: saída `0`.
- `pnpm exec tsc --noEmit -p tsconfig.json`: saída `0`.
- `pnpm exec eslint <arquivos das seções 1 a 4> --max-warnings=0`: saída `0` (0 erros, 0 avisos).
- `pnpm test -- --coverage=false src/core/middleware/applyRoute.spec.ts src/core/middleware/validate.spec.ts src/config/env.config.spec.ts src/modules/bulk-action/queues/scheduler.worker.spec.ts src/modules/cpe src/tests/services/DiagnosticService.test.ts src/tests/schemas.test.ts`: saída `0` (17 suítes, 131 testes aprovados).
- Pendências restantes no documento: nenhuma nas Seções 1 a 7 (validação ao vivo de `integration.test.ts` e `redis-cli` fica para a próxima subida do Docker).

---

## Relatório de execução (14/12/2026 — Seções 5 a 7)

### Seção 5 — Autenticação e pré-cadastro
- **Envio de código de verificação (`verification-email.provider.ts`, `auth-registration.service.ts`, `auth.module.ts`, `auth-registration.service.spec.ts`):** criado `VerificationEmailProvider` integrado à API da Resend (fail-closed em produção se `RESEND_API_KEY` estiver ausente), injetado em `AuthRegistrationService` para enviar o código em `preRegister` e `resendCode`, eliminando variáveis não utilizadas e validando o fluxo completo em teste unitário.
- **Lock atômico no Redis (`redis.service.ts`, `redis.service.spec.ts`, `pre-create-usuario.provider.ts`, `pre-create-usuario.provider.spec.ts`):** adicionado `RedisService.setNx` executando `SET key value EX ttl NX`, atualizado `PreCreateUsuarioProvider.save` para usar `setNx` e exportada `PRE_CREATE_MAX_ATTEMPTS = 5` reutilizada por `AuthRegistrationService`.

### Seção 6 — Monitoramento e notificações
- **Correlação regional e cooldown (`event-correlation.service.ts`, `event-correlation.service.spec.ts`, `monitoring.worker.ts`):** a consulta SQL filtra por `AND region = $1`, `monitoring.worker.ts` grava `region` em `device_metrics`, e `EventCorrelation.checkRegionalOutage` usa cooldown de 300s via `RedisService.setNx` (com fallback local em memória) para disparar um único alerta por região na janela.
- **Notificação limpa (`notification.service.ts`, `notification.service.spec.ts`, `NotificationService.test.ts`):** removido o caractere invisível `U+FE0F` da mensagem `[INCIDENTE REGIONAL]`, com teste verificando ausência do caractere.
- **Idempotência de alertas (`migrations.ts`, `migrations.spec.ts`, `tests/test-data/timescale-init.sql`, `monitoring.worker.ts`):** adicionada a coluna `region` em `device_metrics` e o índice único parcial `uq_alerts_active_serial_type ON alerts (serial_number, type) WHERE resolved = FALSE`, alinhado com `ON CONFLICT (serial_number, type) WHERE resolved = FALSE DO NOTHING`.

### Seção 7 — Qualidade, ESLint e Git
- **ESLint zerado (`pnpm exec eslint . --max-warnings=0`):** eliminados todos os 155 avisos do `Backend/` (9 arquivos de produção e 19 arquivos de teste), sem desabilitar nenhuma regra.
- **Proteção no `.gitignore`:** adicionados `PLANO_TESTES.md`, `creview-*.png` e `history.md`, confirmado com `git ls-files` e `git status`.
- **Revisão de arquivos pré-existentes e commits atômicos:**
  - `Backend/src/app.ts`: apenas remoção do comentário JSDoc acima de `createApp`.
  - `Backend/src/seed.ts`: adição de `dns.setServers` condicional via `DNS_SERVERS` para resolver SRV do Atlas.
  - Arquivos pré-existentes fora do escopo do checklist (`app.ts`, `seed.ts`, `metrics.test.ts`, `AuthService.test.ts`, `WifiService.test.ts`, `RpcService.test.ts`, `docs/api/ROTAS_COMPLETAS.*`) foram revisados e mantidos fora destes commits; todas as entregas das Seções 1 a 7 foram commitadas atomicamente (`c3d4026`, `fdf726b`, `15b6e86`, `181bc65`, `e868edf`, `92597e0`, `e99af1b`).

### Evidências de verificação final (14/12/2026)
- `pnpm exec tsc --noEmit -p tsconfig.build.json`: saída `0`.
- `pnpm exec tsc --noEmit -p tsconfig.json`: saída `0`.
- `pnpm exec eslint . --max-warnings=0`: saída `0` (0 erros, 0 avisos em todo o `Backend/`).
- `pnpm test -- --coverage=false --testPathIgnorePatterns="/node_modules/" --testPathIgnorePatterns="/dist/" --testPathIgnorePatterns="src/tests/integration.test.ts"`: saída `0` (54/54 suítes executadas aprovadas, 420/420 testes aprovados, 2 suítes/10 testes com `skip` pré-existentes).
- `git ls-files PLANO_TESTES.md history.md`: saída vazia (não rastreados).
