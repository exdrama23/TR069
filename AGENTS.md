# AGENTS.md - TR-069 Management System

Este arquivo define as instrucoes do projeto para OpenCode. **Qualquer sessao deve ler este arquivo primeiro.**

---

## AIOX + GSD Integration

**Este projeto usa AIOX e GSD juntos.** Nao sao sistemas separados — trabalham integrados.

### Como Funciona

| Sistema | Funcao | Exemplo |
|---------|--------|---------|
| **GSD** | Gerencia estado do projeto, fases, planejamento | `/gsd-phase`, `/gsd-plan-phase`, `.planning/` |
| **AIOX** | Orquestra agentes especializados para implementar | `@dev`, `@qa`, `@aiox-master` |

### Fluxo de Trabalho

```
1. GSD gerencia o QUE fazer    → /gsd-plan-phase, /gsd-execute-phase
2. AIOX gerencia QUEM faz      → @dev, @qa, @architect
3. GSD mantem estado            → .planning/STATE.md
4. AIOX orquestra execucao      → @aiox-master delega via task tool
```

### Exemplo Pratico

**Voce**: "Implementar fase 5 do projeto"

**Orion (aiox-master) faz**:
1. Le `.planning/STATE.md` (GSD) para saber o estado atual
2. Usa `/gsd-execute-phase` para obter o plano da fase
3. Delega tarefas para agentes AIOX:
   - `@dev` implementa codigo
   - `@qa` revisa qualidade
   - `@devops` faz push
4. Atualiza `.planning/STATE.md` com progresso (GSD)

### Regras de Integracao

1. **Estado vive no GSD** — `.planning/STATE.md` e a fonte da verdade
2. **Agentes sao do AIOX** — `@dev`, `@qa`, etc. implementam
3. **Planejamento usa GSD** — `/gsd-plan-phase`, `/gsd-execute-phase`
4. **Execucao usa AIOX** — `@aiox-master` orquestra agentes
5. **Ambos atualizam estado** — fim de sessao: atualizar `.planning/STATE.md`

---

## Project Overview

**Sistema de Gerenciamento TR-069** — Plataforma completa para gerenciamento de dispositivos de telecom via protocolo TR-069 com GenieACS.

### Tech Stack
- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + TypeScript + Vite
- **Database**: MongoDB (Mongoose) + TimescaleDB + Redis
- **Queue**: BullMQ for async processing
- **ACS**: GenieACS for TR-069 device management
- **Real-time**: Socket.io for live updates
- **Package Manager**: pnpm (monorepo)

### Current Status
- **Phase**: 5 of 5 (Quality & CI/CD)
- **State File**: `.planning/STATE.md`
- **Config**: `.planning/config.json`

---

## Core Rules

1. **CLI First** — Toda funcionalidade nova DEVE funcionar via CLI antes de qualquer UI
2. **Story-Driven** — Todo desenvolvimento comeca e termina com uma story em `docs/stories/`
3. **Quality Gates** — Rodar lint, typecheck, test antes de marcar task completa
4. **No Invention** — Nao inventar requisitos fora dos artefatos existentes
5. **Agent Authority** — Respeitar autoridade exclusiva de cada agente

---

## Context Between Sessions

### How State Persists
1. **`.planning/STATE.md`** — Current project state (read this first in new sessions)
2. **`.planning/config.json`** — GSD configuration
3. **`docs/STATE.md`** — Human-readable project state
4. **`docs/planning/ANALISE completa-TR069.md`** — Full analysis report (architecture, quality, gaps)
5. **`docs/planning/`** — Phase plans and research

### Session Start Checklist
When starting a new session:
1. Read `AGENTS.md` (this file)
2. Read `.planning/STATE.md` for current state
3. Read `docs/STATE.md` for detailed status
4. Read `docs/planning/ANALISE completa-TR069.md` for analysis context
5. Check `docs/planning/` for active phase

### Session End Checklist
When ending a session:
1. Update `.planning/STATE.md` with current progress
2. Update `docs/STATE.md` if significant changes
3. Update `docs/planning/ANALISE completa-TR069.md` if new findings
4. Run `/gsd-pause-work` if mid-task
5. Commit changes with descriptive message

---

## Project Map

```
TR069/
├── Backend/
│   ├── src/
│   │   ├── modules/          # Feature modules (wifi, backup, firmware, etc.)
│   │   ├── controllers/      # Express controllers (21+ controllers)
│   │   ├── services/         # Business logic
│   │   ├── models/           # Mongoose models (17+ models)
│   │   ├── queues/           # BullMQ workers (17+ queues)
│   │   ├── middleware/       # Express middleware
│   │   └── config/           # Configuration
│   └── tests/                # Backend tests
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── pages/            # Page components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── services/         # API services
│   │   └── stores/           # State management
│   └── public/               # Static assets
├── tests/                    # Integration tests
├── docs/                     # Documentation
│   ├── planning/             # Phase plans and research
│   ├── STATE.md              # Current project state
│   └── README.md             # Project overview
├── .planning/                # GSD state management
│   ├── config.json           # GSD configuration
│   └── STATE.md              # Current GSD state
└── .opencode/                # OpenCode configuration
    ├── agents/               # Agent definitions (AIOX + GSD)
    ├── hooks/                # GSD hooks
    └── get-shit-done/        # GSD framework
```

---

## Quality Gates

### Before Marking Task Complete
1. `pnpm -r lint` — No errors
2. `pnpm -r build` — Builds successfully
3. `pnpm test:run` — All tests pass
4. Update story checkboxes and file list

### Test Commands
```bash
pnpm test:run          # Run all tests (starts infra, runs tests, stops infra)
pnpm test:dev          # Run tests in dev mode (keeps infra running)
pnpm infrastructure:up # Start only infrastructure (mongo, redis, timescaledb)
```

---

## Agent Shortcuts (OpenCode)

Use `@agent-name` to activate agents:

| Agent | Persona | Use For |
|-------|---------|---------|
| `@dev` | Dex | Code implementation, debugging, refactoring |
| `@architect` | Aria | Architecture design, tech stack, API design |
| `@sm` | River | Story creation, sprint planning, backlog |
| `@pm` | Morgan | PRD creation, epic management, product strategy |
| `@po` | Pax | Backlog management, story refinement |
| `@qa` | Quinn | Code review, quality gates, test architecture |
| `@analyst` | Atlas | Market research, competitive analysis |
| `@devops` | Gage | Git push, PR creation, CI/CD (ONLY agent that pushes) |
| `@data-engineer` | Dara | Database design, migrations, RLS |
| `@ux-design-expert` | Uma | Design systems, wireframes, accessibility |
| `@aiox-master` | Orion | Master Orchestrator — delegates to specialists |

### Commands
- `*develop {story-id}` — Implement story tasks
- `*run-tests` — Execute linting and tests
- `*review {story-id}` — QA story review
- `*sessao-principal` — Load full project context (P0/P1 fixes, analysis, next steps)
- `*exit` — Exit current agent mode

---

## GSD (Get-Shift-Done) Commands

GSD is installed and configured. Use these commands for project management:

### Project Management
- `/gsd-new-project` — Initialize new project
- `/gsd-health` — Check project health
- `/gsd-progress` — Show current progress
- `/gsd-stats` — Show project statistics

### Phase Management
- `/gsd-phase` — Show current phase status
- `/gsd-plan-phase` — Plan next phase
- `/gsd-execute-phase` — Execute current phase
- `/gsd-validate-phase` — Validate phase completion
- `/gsd-complete-milestone` — Complete a milestone

### Development Workflow
- `/gsd-do` — Execute a task
- `/gsd-fast` — Quick task execution
- `/gsd-code-review` — Code review
- `/gsd-add-tests` — Add tests for current work

### Documentation
- `/gsd-docs-update` — Update documentation
- `/gsd-map-codebase` — Map codebase structure
- `/gsd-ingest-docs` — Ingest planning documents

### State Management
- `/gsd-pause-work` — Pause current work and save state
- `/gsd-resume-work` — Resume paused work
- `/gsd-session-report` — Generate session report

---

## Context Between Sessions

### How State Persists
1. **`.planning/STATE.md`** — Current project state (read this first in new sessions)
2. **`.planning/config.json`** — GSD configuration
3. **`docs/STATE.md`** — Human-readable project state
4. **`docs/planning/`** — Phase plans and research

### Session Start Checklist
When starting a new session:
1. Read `AGENTS.md` (this file)
2. Read `.planning/STATE.md` for current state
3. Read `docs/STATE.md` for detailed status
4. Check `docs/planning/` for active phase

### Session End Checklist
When ending a session:
1. Update `.planning/STATE.md` with current progress
2. Update `docs/STATE.md` if significant changes
3. Run `/gsd-pause-work` if mid-task
4. Commit changes with descriptive message

---

## Key Files Reference

| File | Purpose |
|------|---------|
| `AGENTS.md` | This file — project instructions |
| `.planning/STATE.md` | GSD state management |
| `.planning/config.json` | GSD configuration |
| `docs/STATE.md` | Current project state |
| `docs/README.md` | Project overview |
| `docs/REQUIREMENTS.md` | Project requirements |
| `docs/ROADMAP.md` | Project roadmap |
| `docs/planning/` | Phase plans and research |
| `opencode.json` | OpenCode agent configuration |
| `.opencode/agents/` | Agent definitions |

---

## Common Commands

### Development
```bash
pnpm dev                # Start development (infra + backend + frontend)
pnpm build              # Build all packages
pnpm lint               # Lint all packages
```

### Testing
```bash
pnpm test:run           # Run all tests
pnpm test:dev           # Run tests in dev mode
pnpm infrastructure:up  # Start infrastructure only
pnpm infrastructure:down # Stop infrastructure
```

### Database
```bash
# MongoDB is used for main data
# TimescaleDB for temporal metrics
# Redis for caching and queues
```

---

*Synkra AIOX + GSD Configuration v2.0*
*TR-069 Management System*
