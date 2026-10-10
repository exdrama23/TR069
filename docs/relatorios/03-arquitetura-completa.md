# Sistema de Gestão TR-069 — Relatório 3 de 5
## Arquitetura Completa: Frontend, Backend, Dados e Infraestrutura

| Campo | Valor |
|---|---|
| Documento | 03 — Arquitetura Completa |
| Data | Setembro/2026 |
| Público | Gestão executiva e corpo técnico |

---

## Sumário executivo

Arquitetura em três camadas desacopladas: **painel web estático**, **API com workers persistentes** e **dados gerenciados**, integrando-se ao **GenieACS** (fala TR-069 com os CPEs) e ao **IXC** (ERP com os contratos). Cada camada escala e faz deploy independente; nenhuma guarda estado local crítico.

---

## 1. Diagrama macro

```
                        ┌─────────────────────────┐
                        │  Navegador do operador  │
                        └────────┬────────────────┘
                                 │ HTTPS
              ┌──────────────────▼──────────────────┐
              │  Frontend (Vercel CDN / nginx)      │
              │  React + Vite · same-origin /api    │
              └──────────────────┬──────────────────┘
                                 │ HTTPS + WebSocket
              ┌──────────────────▼──────────────────┐
              │  Backend API (Render, Node 24)      │
              │  Express · DI · filas · schedulers  │
              └─┬───────┬────────┬────────┬─────────┘
                │       │        │        │
      ┌─────────▼──┐ ┌──▼───┐ ┌──▼──────┐ ┌▼────────────────┐
      │ MongoDB    │ │Redis │ │Timescale│ │ GenieACS · IXC  │
      │ Atlas      │ │Cloud │ │  (PG)   │ │ (integrações)   │
      │ operação   │ │cache,│ │métricas │ │ TR-069 · ERP    │
      │            │ │filas │ │séries   │ │                 │
      └────────────┘ └──────┘ └─────────┘ └─────────────────┘
```

## 2. Frontend

- Aplicação React SPA com lazy-loading por módulo (dashboard, CPEs, bulk, firmware, mapa, auditoria, usuários, status pública).
- Dados via TanStack Query (cache/deduplicação) e tempo real via Socket.io (progresso de jobs, mudanças de status).
- Em produção, servida pelo nginx com proxy `/api` e `/socket.io` — navegador enxerga **uma origem só** (sem CORS, sem problema de cookie).
- Design system próprio (Tailwind), topo­logia com xyflow, formulate upload com preview.

## 3. Backend

**Camadas** (fluxo único, sem atalhos):

```
Rotas (Express) → Controller (HTTP) → Service (regra pura)
→ Repository → Model (Mongoose) → MongoDB
```

**Módulos principais**: auth (MFA/RBAC/sessões), user, cpe (CRUD + comandos + estratégias TR-098/181), wifi, firmware, bulk-action, csv-import, monitoring, diagnostics, discovery/ports/location, provisioning/automations, templates, credentials, map, backup, audit, message-templates, service, settings, webhook, status, metrics.

**Assíncrono** (8 filas BullMQ com retry/backoff): wifi-config, firmware-update, template-config, bulk-action, scheduled-tasks, mass-backup, service-tasks, monitoring-tasks, csv-import. Registro central com observabilidade e shutdown ordenado embutidos.

**Agendadores em processo**: monitoramento (5 min), sync IXC (5 min), bulk scheduler (30 s), rotação de backup (12 h), limpeza de logs (24 h).

**EventBus interno**: desacopla auditoria e notificações socket dos fluxos principais; Outbox garante que auditoria não se perca em falha.

## 4. Dados

| Banco | O que guarda | Padrão de acesso |
|---|---|---|
| MongoDB Atlas | Dispositivos, usuários, níveis, auditoria (90 dias), ações, firmware, templates, credenciais | Índices em serialNumber, status, deviceId+timestamp; leituras quentes via cache Redis |
| TimescaleDB | `device_metrics` (latência, perda, sinal, CPU/mem, status) e `alerts` | Inserts em lote pelo worker; agregação por intervalo (`time_bucket`) |
| Redis | Sessões/tokenVersion, cache de listagens, staging de CSV, filas BullMQ | TTLs por caso (sessão 2h/7d, tokenVersion 30d, listagem 30s, CSV 30min) |

## 5. Docker e ambientes

| Ambiente | Composição |
|---|---|
| Desenvolvimento | API + painel locais; apenas stub IXC em container; bancos e filas gerenciados na nuvem |
| Teste (`tests/docker-compose.test.yml`) | Mongo, Redis, Timescale e stubs de IXC/GenieACS isolados; suíte de integração ponta a ponta |
| Produção (`docker-compose.prod.yml`) | Backend + frontend (nginx) + Mongo/Redis/Timescale **com autenticação**, portas de banco internas à rede, healthchecks e volumes persistentes; segredos via `.env` (nunca commitado) |

Portas (dev): API 3005, painel 5173, stubs IXC 3002 / GenieACS 7557, Timescale local 5435.

## 6. Segurança em camadas

Edge (helmet, CORS allowlist, rate limit global + por rota) → Auth (JWT curto + refresh rotativo, MFA, tokenVersion com revogação) → CSRF double-submit em mutações → validação Zod → RBAC → auditoria. Segredos fora do git; senhas com argon2id.

## 7. Fluxos principais (resumo)

- **Reboot**: painel → API (auth+CSRF+rate) → adapter GenieACS (breaker+retry) → task no CPE → audit + socket.
- **Monitoramento**: scheduler → fila (16k jobs) → workers (ping → Timescale + alerta + evento) → painel em tempo real.
- **Import CSV**: upload → validação/preview → staging Redis → job → `insertMany` em lotes → progresso via polling → audit de resumo.
