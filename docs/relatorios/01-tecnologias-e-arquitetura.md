# Sistema de Gestão TR-069 — Relatório 1 de 5
## Tecnologias, Decisões de Arquitetura e Padrões de Engenharia

| Campo | Valor |
|---|---|
| Documento | 01 — Tecnologias e Arquitetura |
| Data | Setembro/2026 |
| Público | Gestão executiva e corpo técnico |
| Status do sistema | Candidato a produção — em validação de piloto |

---

## Sumário executivo

O sistema de gestão TR-069 é uma plataforma web para operação remota de roteadores/ONUs de provedor (provisionamento, diagnóstico, Wi-Fi, firmware e monitoramento), projetada para uma base de **16 mil dispositivos**. A stack foi escolhida com dois critérios: **velocidade de entrega com time enxuto** e **custo operacional previsível** (serviços gerenciados em vez de infraestrutura própria).

Arquiteturalmente, o sistema segue padrões consagrados de backend (camadas, injeção de dependência, filas, resiliência), o que o torna auditável, testável e evolutivo. O código compila sem erros, conta com aproximadamente **250 testes automatizados** e pipeline de integração contínua. A validação em ambiente de desenvolvimento e homologação está concluída; a validação em produção aguarda acesso às integrações reais (IXC e GenieACS de produção), com piloto controlado planejado — ver Relatório 4.

---

## 1. Visão geral do sistema

- **O quê**: console NOC (operação de rede) para gerenciar o parque de CPEs via protocolo TR-069.
- **Para quem**: equipe de operações e suporte do provedor (níveis L1/L2) e administração.
- **Escala-alvo**: 16.000 dispositivos, com ciclos de monitoramento de 5 minutos.
- **Modelo de deploy**: frontend estático (CDN) + API em serviço persistente + bancos e filas gerenciados — sem servidor próprio para manter.

---

## 2. Stack tecnológica e justificativas

### 2.1 Backend — Node.js 24 + TypeScript + Express

| Tecnologia | Papel | Por que foi escolhida |
|---|---|---|
| Node.js 24 (LTS) | Runtime | Ecossistema maduro para I/O de rede; mesma linguagem do frontend reduz custo de contexto da equipe |
| TypeScript (strict) | Linguagem | Tipos estáticos eliminam categorias inteiras de defeito em tempo de execução; `tsc` com zero erro é gate do pipeline |
| Express | Framework HTTP | Simples, estável e suficiente para API de gestão; sem a complexidade operacional de frameworks reativos para este perfil de carga |
| tsyringe | Injeção de dependência | Desacopla serviços de implementações; viabiliza testes unitários com mocks e troca de provedores sem reescrita |
| Zod | Validação de bordas | Todo input externo (corpo, query, CSV) é validado por schema antes de tocar regra de negócio |
| Mongoose + MongoDB Atlas | Banco operacional | Modelo de documento adere ao domínio (dispositivos com atributos heterogêneos por vendor); Atlas elimina operação de banco (backup, patching, alta disponibilidade) |
| TimescaleDB (PostgreSQL) | Métricas temporais | Séries temporais (latência, perda, sinal) com compressão e agregação por intervalo — inadequadas para o Mongo operacional |
| Redis + BullMQ | Cache, sessões e filas | Sessões/tokenVersion em memória (latência sub-milissegundo), cache de listagens e 8 filas de trabalho com retry e backoff para operações longas (firmware, bulk, monitoramento) |
| Socket.io | Tempo real | Eventos de progresso e mudança de status empurrados ao painel sem polling |
| pino | Logs estruturados | Logs em JSON, prontos para agregação e alerta |

### 2.2 Integrações southbound/northbound

| Integração | Papel | Decisão |
|---|---|---|
| GenieACS (NBI) | Servidor ACS — fala TR-069 com os CPEs | **Reuso em vez de reimplementação**: protocolo CWMP + interop por vendor custariam anos para reconstruir. O sistema consome a API northbound via adapter resiliente (circuit breaker + retry) com estratégias por modelo (TR-098/TR-181) |
| IXC Soft (ERP) | Fonte de roteadores/contratos | Cliente HTTP com listagem paginada; webhooks com validação de segredo. Sync bidirecional em evolução (Relatório 2) |

### 2.3 Frontend — React + TypeScript + Vite + Tailwind

| Tecnologia | Papel | Por que foi escolhida |
|---|---|---|
| React 18 + TypeScript | Interface | Mesmo ecossistema do backend; tipagem compartilhada reduz defeitos de contrato |
| Vite | Build | Compilação rápida; bundle estático servido por CDN (custo marginal ~zero) |
| Tailwind CSS | Estilo | Design system próprio consistente sem overhead de biblioteca de componentes pesada |
| TanStack Query | Dados remotos | Cache, deduplicação e revalidação automáticos — evita tempestades de requisição ao backend |
| xyflow | Topologia de rede | Grafo interativo da rede local por dispositivo |
| nginx (prod) | Proxy reverso | Same-origin para API (`/api`) e Socket.io — elimina classes de problema com CORS e cookies em produção |

### 2.4 Infraestrutura e entrega

| Tecnologia | Papel | Por que foi escolhida |
|---|---|---|
| Docker + Compose | Ambientes dev/teste/prod | Paridade entre máquina do desenvolvedor e produção; subir o ambiente é um comando |
| Vercel (frontend) | Hospedagem do painel | CDN global com deploy por push; custo zero na faixa inicial |
| Render (backend) | Hospedagem da API | Processo Node persistente (exigido por WebSocket e workers) sem gerenciar VPS |
| MongoDB Atlas / Redis Cloud / Postgres gerenciado | Dados | Operação, backup e escala delegados a provedores; time focado no produto |
| pnpm (workspaces) | Gerenciador de pacotes | Installs rápidos e lockfile único para monorepo (Backend, frontend, testes) |

---

## 3. Padrões arquiteturais aplicados

- **Camadas estritas** — Controller (HTTP) → Service (regra pura, sem `req/res`) → Repository → Model. Regra de negócio testável sem subir servidor.
- **Injeção de dependência** — singletons registrados por módulo; provedores trocáveis (ex.: adapters por vendor).
- **Resiliência** — Circuit Breaker + Retry com jitter no GenieACS; Bulkhead (concorrência limitada por worker); Outbox para auditoria; EventBus desacoplando auditoria e tempo real.
- **Filas como espinha dorsal** — operações longas ou em massa nunca bloqueiam a API: enfileiram, processam com retry/backoff e reportam progresso (polling ou socket).
- **Shutdown gracioso** — em `SIGTERM/SIGINT` o backend drena conexões, fecha workers/filas e conexões de dados antes de sair (requisito para deploys sem perda).
- **Estratégias por vendor** — TR-098 vs TR-181 resolvidos por factory + builder, isolando diferenças de firmware do resto do código.

---

## 4. Qualidade e governança de código

- TypeScript `strict` com build zerado como gate; ESLint com regra de raiz de monorepo.
- Aproximadamente 250 testes Jest (unitários + serviços com mocks + supertest em endpoints públicos), além de suíte de integração contra infraestrutura real conteinerizada.
- CI executa lint, typecheck e testes a cada push; convenção de commits padronizada.
- Documentação viva do padrão arquitetural no repositório.

---

## 5. Status de validação — nota técnica transparente

O sistema está **validado em desenvolvimento e homologação** (builds verdes, testes automatizados, boot comprovado contra bancos gerenciados reais). A validação em **produção** — tráfego real, frota real, integrações reais — ainda não ocorreu, pois depende de acesso ao **IXC e ao GenieACS de produção**, indisponíveis até o momento.

Isso não é uma limitação do código: é o plano de trabalho. O Relatório 4 detalha o piloto controlado (canário de 100 → 1.000 → 16.000 dispositivos) com critérios objetivos de promoção, rollback definido e observabilidade ligada desde o primeiro dispositivo — procedimento padrão para sistemas desta criticidade.
