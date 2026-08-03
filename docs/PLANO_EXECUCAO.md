# TR-069 — Plano de Execucao: Manutencao e Qualidade

## Visao Geral

Documento mestre de execucao para 6 tarefas de manutencao e qualidade no projeto TR-069.
Apos conclusao da Fase 5, este arquivo deve ser deletado e as documentacoes existentes atualizadas.

---

## Fase 0: Axios vs Fetch

**Status: JA RESOLVIDO — Nenhuma acao necessaria**

O codigo fonte ja utiliza axios exclusivamente:
- 37 referencias `axios` em 13 arquivos
- Zero chamadas `fetch()` nativas
- Axios instalado em `Backend/package.json` e `frontend/package.json` (ambos `^1.13.6`)
- Usado com instancias customizadas (`axios.create()`), interceptors (frontend: auth token), `isAxiosError()` type narrowing

**Nada a fazer.** Pular para Fase 1.

---

## Fase 1: Habilitar Lint no Backend

**Esforco: ~1h** | **Impacto: Medio** | **Depende de: Nenhuma**

### 1.1 Instalar Dependencias (Backend)

```bash
cd Backend
pnpm add -D eslint @eslint/js typescript-eslint
```

### 1.2 Criar `Backend/eslint.config.js`

Criar arquivo de configuracao flat (ESLint 9+), mesmo estilo do frontend:

```javascript
// eslint.config.js
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-floating-promises': 'error',
      'no-console': 'warn',
    },
  },
  {
    ignores: ['dist/', 'node_modules/', '*.js', '*.mjs'],
  },
);
```

### 1.3 Atualizar `Backend/package.json`

Adicionar ao objeto `"scripts"`:

```json
"lint": "eslint ."
```

### 1.4 Rodar e Corrigir

```bash
cd Backend
pnpm lint
```

Corrigir erros automaticamente:

```bash
pnpm lint --fix
```

Erros comuns esperados:
- `no-explicit-any`: ~50+ ocorrencias. Corrigir com `// eslint-disable-next-line @typescript-eslint/no-explicit-any` onde o `any` e intencional (ex: callbacks de middleware), ou tipar corretamente.
- `no-unused-vars`: ~10-20 ocorrencias. Remover ou prefixar com `_`.
- `no-floating-promises`: ~5-10 ocorrencias. Adicionar `await` ou `.catch()`.

### 1.5 Validar na Raiz

```bash
pnpm -r lint
```

Deve passar sem erros em ambos os pacotes (Backend + frontend).

---

## Fase 2: Configurar CI/CD Pipeline (GitHub Actions)

**Esforco: 4-8h** | **Impacto: Alto** | **Depende de: Fase 1 (lint no Backend)**

### 2.1 Criar Dockerfiles

#### `Backend/Dockerfile`

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package.json .
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

#### `frontend/Dockerfile`

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### `frontend/nginx.conf` (se necessario)

### 2.2 Criar `.dockerignore`

`Backend/.dockerignore` e `frontend/.dockerignore`:
```
node_modules
dist
.git
*.md
.env*
```

### 2.3 Criar Workflow GitHub Actions

Arquivo: `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  NODE_VERSION: '20'

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm -r lint

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm -r build

  test:
    runs-on: ubuntu-latest
    services:
      mongo:
        image: mongo:7
        ports: ['27017:27017']
      redis:
        image: redis:7-alpine
        ports: ['6379:6379']
      timescaledb:
        image: timescale/timescaledb:latest-pg15
        ports: ['5433:5432']
        env:
          POSTGRES_PASSWORD: postgres
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter Backend test:integration

  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm -r build

  docker:
    if: github.ref == 'refs/heads/main'
    needs: [lint, typecheck, test, build]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build Backend Docker
        run: docker build -t tr069-backend -f Backend/Dockerfile .
      - name: Build Frontend Docker
        run: docker build -t tr069-frontend -f frontend/Dockerfile .
```

### 2.4 Configurar Coverage Reporter (opcional para CI)

Adicionar ao `Backend/jest.config.ts`:

```typescript
collectCoverage: true,
collectCoverageFrom: [
  'src/**/*.ts',
  '!src/tests/**',
  '!src/**/*.d.ts',
],
coverageDirectory: 'coverage',
coverageReporters: ['text', 'lcov', 'clover'],
coverageThreshold: {
  global: {
    branches: 30,
    functions: 30,
    lines: 30,
    statements: 30,
  },
},
```

### 2.5 Atualizar `Backend/package.json`

Adicionar script `test:ci` para CI:

```json
"test:ci": "cross-env NODE_OPTIONS=--experimental-vm-modules NODE_ENV=test jest --ci --coverage"
```

---

## Fase 3: Swagger/OpenAPI

**Esforco: 2-4h** | **Impacto: Alto** | **Depende de: Nenhuma**

### 3.1 Instalar Dependencias

```bash
cd Backend
pnpm add swagger-ui-express @asteasolutions/zod-to-openapi
pnpm add -D @types/swagger-ui-express
```

### 3.2 Criar `Backend/src/config/openapi.ts`

Arquivo central de configuracao OpenAPI:

```typescript
// src/config/openapi.ts
import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';

export const registry = new OpenAPIRegistry();

// Registrar schemas Zod como componentes OpenAPI
// Exemplo:
// registry.register('Cpe', CpeSchema);
// registry.registerPath({
//   method: 'get',
//   path: '/api/cpes',
//   summary: 'List all CPEs',
//   tags: ['CPE'],
//   responses: { 200: { description: 'List of CPEs' } },
// });

export function generateOpenApiDoc() {
  const generator = new OpenApiGeneratorV3(registry.definitions);
  return generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'TR-069 ACS API',
      version: '1.0.0',
      description: 'API de gerenciamento de CPEs TR-069',
    },
    servers: [{ url: '/api', description: 'API server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  });
}
```

### 3.3 Registrar no `Backend/src/index.ts`

Adicionar apos as routes:

```typescript
import swaggerUi from 'swagger-ui-express';
import { generateOpenApiDoc } from './config/openapi';

const swaggerDoc = generateOpenApiDoc();
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));
app.get('/api-docs.json', (_req, res) => res.json(swaggerDoc));
```

### 3.4 Registrar Schemas e Rotas (Trabalho Principal)

Para cada schema Zod existente em `src/schemas/`:
1. Importar no `openapi.ts`
2. Registrar com `registry.register()`

Para cada rota em `src/routes/`:
1. Criar entry `registry.registerPath()` documentando:
   - Method + path
   - Parametros (path, query, body)
   - Responses (status, description, schema)
   - Tags (agrupamento)

### 3.5 Ordem de Documentacao (80 endpoints)

Priorizar rotas mais usadas:

| Batch | Rotas | Qtd |
|-------|-------|-----|
| 1 | auth, cpe (CRUD basico) | ~12 |
| 2 | cpe (diagnosticos, acoes, wifi) | ~15 |
| 3 | monitoring, audit, map | ~10 |
| 4 | templates, message-templates, bulk-actions | ~15 |
| 5 | users, credentials, profiles, files | ~15 |
| 6 | automation, settings, firmware, backup, services, webhook | ~15 |

### Referencia

Usar `docs/api/ROTAS_POSTMAN.md` (1226 linhas) como fonte dos exemplos de request/response.

---

## Fase 4: Refatorar CpeController

**Esforco: 4-6h** | **Impacto: Alto** | **Depende de: Testes (Fase 5) — ou executar com cuidado**

### 4.1 Estrutura Atual

```
CpeController.ts (1248 linhas, 16.6x a media dos outros controllers)
  CRUD: getAll, getById, create, update, deleteCpe (5 metodos)
  Acoes: reboot, sync, scheduleTask (3 metodos)
  Wifi (duplicado com WifiService): updateWifi, updateWifiPassword, updateWifiChannel (3 metodos)
  Diagnosticos: runPingDiagnostic, runTracerouteDiagnostic, getDiagnosticResults (3 metodos)
  RPC: customRpc, handleNewRpcFormat, handleLegacySetParameter, getRpcParameters (4 metodos)
  Localizacao: getLocation (1 metodo)
  Descoberta: getDiscovery, getConnectedDevices, getPorts (3 metodos)
  Outros: getLogs, getHealth (2 metodos)
```

### 4.2 Extrair `DiagnosticService` (baixo risco)

Criar `Backend/src/services/DiagnosticService.ts`:

```typescript
export class DiagnosticService {
  static async runPing(deviceId: string, host?: string, ...)
  static async runTraceroute(deviceId: string, host?: string, ...)
  static async getResults(deviceId: string, type: 'ping' | 'traceroute', ...)
}
```

Mover de CpeController:
- `runPingDiagnostic()` -> `DiagnosticService.runPing()`
- `runTracerouteDiagnostic()` -> `DiagnosticService.runTraceroute()`
- `getDiagnosticResults()` -> `DiagnosticService.getResults()`

### 4.3 Extrair `LocationService` (baixo risco)

Criar `Backend/src/services/LocationService.ts`:

```typescript
export class LocationService {
  static async getDeviceLocation(deviceId: string)
}
```

Mover de CpeController:
- `getLocation()` com logica de estimativa de coordenadas

### 4.4 Extrair `DiscoveryService` (baixo risco)

Criar `Backend/src/services/DiscoveryService.ts`:

```typescript
export class DiscoveryService {
  static async getNetworkDevices(deviceId: string)
  static async getConnectedHosts(deviceId: string)
  static async getDevicePorts(deviceId: string)
}
```

Mover de CpeController:
- `getDiscovery()` -> `DiscoveryService.getNetworkDevices()`
- `getConnectedDevices()` -> `DiscoveryService.getConnectedHosts()`
- `getPorts()` -> `DiscoveryService.getDevicePorts()`

### 4.5 Extrair `RpcService` (medio risco)

Criar `Backend/src/services/RpcService.ts`:

```typescript
export class RpcService {
  static readonly VALID_WRITE_PREFIXES = [...]
  static readonly BLOCKED_PREFIXES = [...]
  static readonly ALLOWED_RPCS = [...]

  static async execute(deviceId: string, rpc: string, params?: any)
  static async setParameter(deviceId: string, parameter: string, value: any)
  static async getWritableParameters(deviceId: string)
}
```

Mover de CpeController:
- `customRpc()` -> `RpcService.execute()`
- `handleNewRpcFormat()` -> logica interna de `RpcService`
- `handleLegacySetParameter()` -> `RpcService.setParameter()`
- `getRpcParameters()` -> `RpcService.getWritableParameters()`
- Constantes `VALID_WRITE_PREFIXES`, `BLOCKED_PREFIXES`, `ALLOWED_RPCS`

### 4.6 Extrair `DeviceService` (alto valor/risco)

Criar `Backend/src/services/DeviceService.ts`:

```typescript
export class DeviceService {
  static async list(filters: DeviceFilters)
  static async getById(id: string)
  static async create(data: CreateCpeDto)
  static async update(id: string, data: UpdateCpeDto)
  static async delete(id: string)
  static async getHealth(id: string)
}
```

Mover de CpeController:
- `getAll()` -> `DeviceService.list()` — logica de merge pending+genieacs, metric enrichment
- `getById()` -> `DeviceService.getById()` — ICpe assembly
- `create()` -> `DeviceService.create()`
- `update()` -> `DeviceService.update()`
- `deleteCpe()` -> `DeviceService.delete()`
- `getHealth()` -> `DeviceService.getHealth()`

### 4.7 Remover Wifi Duplicado

Apagar de CpeController:
- `updateWifi()` — ja deprecated, WifiController faz isso
- `updateWifiPassword()` — WifiService.changePassword() faz
- `updateWifiChannel()` — WifiService.configureRadio() faz

### 4.8 CpeController Final (~120 linhas)

```typescript
export class CpeController {
  static async getAll(req: Request, res: Response) { ... DeviceService.list() }
  static async getById(req: Request, res: Response) { ... DeviceService.getById() }
  static async create(req: Request, res: Response) { ... DeviceService.create() }
  static async update(req: Request, res: Response) { ... DeviceService.update() }
  static async deleteCpe(req: Request, res: Response) { ... DeviceService.delete() }
  static async reboot(req: Request, res: Response) { ... GenieAcsService.reboot() }
  static async sync(req: Request, res: Response) { ... GenieAcsService.refreshObject() }
  static async getHealth(req: Request, res: Response) { ... DeviceService.getHealth() }
  static async scheduleTask(req: Request, res: Response) { ... taskSchedulerQueue.add() }
  static async getLogs(req: Request, res: Response) { ... GenieAcsService.getDeviceLogs() }
}
```

### 4.9 Validacao

```bash
cd Backend
pnpm build  # nao pode quebrar
pnpm test:integration  # testes existentes precisam passar
```

---

## Fase 5: Aumentar Cobertura de Testes para 80%

**Esforco: 20-40h** | **Impacto: Critico** | **Depende de: Nenhuma**

### 5.1 Configurar Coverage

Atualizar `Backend/jest.config.ts`:

```typescript
export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  transform: { '^.+\\.ts$': ['ts-jest', { useESM: true }] },
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/tests/**',
    '!src/**/*.d.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: { branches: 40, functions: 40, lines: 50, statements: 50 },
    './src/services/': { branches: 60, functions: 60, lines: 70 },
    './src/schemas/': { branches: 80, functions: 80, lines: 80 },
  },
};
```

### 5.2 Criar Test Factories

Criar `Backend/src/tests/factories/`:

```
tests/
  factories/
    cpe.factory.ts       # gera ICpe mock valido
    user.factory.ts      # gera IUser mock valido
    audit.factory.ts     # gera IAuditLog mock valido
    genieacs.factory.ts  # mocka respostas do GenieACS NBI
  mocks/
    genieacs.mock.ts     # jest.mock() do GenieAcsService
    redis.mock.ts        # mock do io/redis para BullMQ
    mongoose.mock.ts     # mock do Mongoose
```

### 5.3 Escrever Testes por Camada (Ordem)

#### Batch A: Schemas (~9 arquivos) — [2h]

Testar validacao Zod:
- `src/schemas/cpe.schema.ts`
- `src/schemas/auth.schema.ts`
- `src/schemas/template.schema.ts`
- (todos os 9 schemas)

Padrao:
```typescript
describe('CpeSchema', () => {
  it('accepts valid data', () => {
    const result = CpeSchema.safeParse({ serialNumber: 'ABC123', ... });
    expect(result.success).toBe(true);
  });
  it('rejects missing serialNumber', () => {
    const result = CpeSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
```

#### Batch B: Services (~12 services) — [8h]

Mockar dependencias externas (axios, mongoose, redis):

```typescript
jest.mock('axios');
describe('GenieAcsService', () => {
  it('reboot calls NBI endpoint', async () => {
    (axios.create as jest.Mock).mockReturnValue(mockInstance);
    await GenieAcsService.reboot('device-1');
    expect(mockNbi.post).toHaveBeenCalledWith('/devices/device-1/tasks', ...);
  });
});
```

#### Batch C: Controllers (~21 controllers) — [8h]

Mockar services, testar request/response:

```typescript
jest.mock('../../services/DeviceService');
describe('CpeController', () => {
  it('getAll returns device list', async () => {
    (DeviceService.list as jest.Mock).mockResolvedValue([mockCpe]);
    const req = mockRequest({ query: {} });
    const res = mockResponse();
    await CpeController.getAll(req, res);
    expect(res.json).toHaveBeenCalledWith([mockCpe]);
  });
});
```

#### Batch D: Middleware, Utils, Config (~10 arquivos) — [2h]

- `middleware/auth.ts` — testar token valido, invalido, expirado
- `middleware/validate.ts` — testar validacao Zod no middleware
- `utils/query.ts` — testar sanitizacao de query params
- `config/pg.ts`, `config/mongo.ts` — testar conexao

#### Batch E: Queues/Workers (~18 arquivos) — [4h]

- Mockar BullMQ + Redis
- Testar processamento de jobs individuais

#### Batch F: Frontend (~95 arquivos) — [16h+] (pode ser fase separada)

Instalar dependencias Frontend:
```bash
cd frontend
pnpm add -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

Criar `frontend/vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
    },
  },
});
```

Adicionar ao `frontend/package.json`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

Prioridade Frontend:
1. `src/services/api.ts` — testar interceptor de auth
2. `src/hooks/` — testar hooks customizados (se existirem)
3. `src/utils/` — testar utilitarios
4. `src/components/` — testar componentes principais (renderizacao com React Testing Library)
5. `src/pages/` — smoke tests de paginas

### 5.4 Scripts para Rodar Testes

```bash
# Backend — todos os testes
cd Backend
pnpm test -- --coverage

# Frontend — todos os testes
cd frontend
pnpm test -- --coverage

# Coverage combinado (raiz)
pnpm -r test -- --coverage
```

### 5.5 Metas de Coverage por Sprint

| Sprint | Controllers | Services | Schemas | Frontend |
|--------|------------|----------|---------|----------|
| 1 | 20% | 30% | 80% | — |
| 2 | 50% | 60% | 100% | 20% |
| 3 | 70% | 80% | 100% | 50% |
| 4 (final) | 80% | 80% | 100% | 70% |

---

## Fase 6: Cleanup

**Apos concluir Fase 5:**

1. **Deletar** `PLANO_EXECUCAO.md` (este arquivo)
2. **Atualizar** `docs/STATE.md`:
   - Remover dividas tecnicas ja resolvidas
   - Adicionar cobertura de testes atual
   - Adicionar Swagger/OpenAPI como concluido
   - Adicionar CI/CD como concluido
   - Adicionar refatoracao do CpeController como concluido
3. **Atualizar** `docs/ROADMAP.md`:
   - Mover Fase 3 itens concluidos para "Concluido"
   - Atualizar timeline se necessario

---

## Resumo de Comandos por Fase

| Fase | Comando Principal |
|------|------------------|
| 1 | `cd Backend && pnpm add -D eslint @eslint/js typescript-eslint` |
| 2 | Criar `.github/workflows/ci.yml`, `Backend/Dockerfile`, `frontend/Dockerfile` |
| 3 | `cd Backend && pnpm add swagger-ui-express @asteasolutions/zod-to-openapi` |
| 4 | Refatorar manualmente, `pnpm build` + `pnpm test:integration` |
| 5 | Escrever testes, `pnpm test -- --coverage` |
| 6 | Deletar este arquivo, atualizar docs |

---

## Checklist Final

- [ ] Fase 0: Verificar que axios ja e o unico HTTP client (OK)
- [ ] Fase 1: Lint no Backend configurado e passando
- [ ] Fase 2: CI/CD pipeline rodando no GitHub Actions
- [ ] Fase 3: Swagger/OpenAPI acessivel em /api-docs
- [ ] Fase 4: CpeController refatorado (~120 linhas)
- [ ] Fase 5: Cobertura de testes > 80%
- [ ] Fase 6: PLANO_EXECUCAO.md deletado, docs atualizados
