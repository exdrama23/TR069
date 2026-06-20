# Guia Completo: Ambiente de Teste Isolado

## Visao Geral

Este documento descreve como criar um ambiente de teste **completamente isolado**, sem dados ficticios, usando **dados reais anonimizados** e **servicos simulados**, permitindo testes realistas e reproduziveis.

### Arquitetura do Ambiente de Teste

```
+-----------------------------------------------------------+
|                    Docker Compose                          |
+-----------------------------------------------------------+
|                                                           |
|  +------------------+   +------------------+              |
|  |     MongoDB      |   |      Redis       |              |
|  |    (Isolated)    |   |    (Isolated)    |              |
|  +--------+---------+   +--------+---------+              |
|           |                       |                        |
|  +--------v-------------------------v---------+            |
|  |              Backend (Node.js)             |            |
|  |              (Test Mode)                   |            |
|  +--------+-------------------------+---------+            |
|           |                         |                      |
|  +--------v---------+    +----------v--------+             |
|  |    IXC Stub      |    |  GenieACS Mock    |             |
|  |   (Express)      |    |  (Express)        |             |
|  +------------------+    +-------------------+             |
|           |                                                |
|  +--------v------------------------------------------------+
|  |           TimescaleDB (PostgreSQL)                      |
|  |           (Metricas temporais)                          |
|  +---------------------------------------------------------+
|
+-----------------------------------------------------------+

Dados: Snapshots anonimizados do banco de producao
```

---

## Setup Rapido (5 minutos)

```bash
# Subir ambiente de teste (raiz do projeto)
docker-compose -f tests/docker-compose.test.yml up -d

# Aguardar servicos ficarem prontos
sleep 10

# Rodar testes
cd Backend
pnpm test:integration

# Limpar ambiente
pnpm test:env:down
```

---

## Docker Compose para Teste

O arquivo real esta em `tests/docker-compose.test.yml` com 5 servicos:

| Servico | Imagem | Porta | Proposito |
|---|---|---|---|
| mongo | mongo:7 | 27017 | Banco de dados MongoDB |
| redis | redis:7-alpine | 6379 | Cache e fila BullMQ |
| ixc-stub | node:20-alpine | 3002 | Mock do IXC |
| genieacs-mock | node:20-alpine | 7557 | Mock do GenieACS |
| timescaledb | timescale/timescaledb:latest-pg15 | 5433 | Metricas temporais |

### Estrutura de diretorios

```
tests/
  docker-compose.test.yml       # Orquestracao Docker
  TESTING_ENVIRONMENT.md        # Este documento
  .env                          # Variaveis de ambiente de teste
  package.json                  # Dependencias
  tsconfig.json                 # Configuracao TypeScript
  test-data/
    mongo-init.js               # Dados iniciais MongoDB
    timescale-init.sql          # Schema TimescaleDB
  test-stubs/
    ixc-stub.ts                 # Mock do IXC
    genieacs-mock.ts            # Mock do GenieACS
    package.json                # Dependencias dos stubs
  demo_noc.ts                   # Script de demonstracao NOC
  massive_populate_noc.ts       # Povoamento massivo
  populate-metrics.ts           # Povoamento de metricas
  test_bulk_action.ts           # Teste de bulk actions
```

---

## Stubs de Servicos

### IXC Stub (`tests/test-stubs/ixc-stub.ts`)

Mock que simula as respostas da API do IXC Soft para:
- Consulta de contrato de cliente
- Consulta de cliente por CPF/CNPJ

### GenieACS Mock (`tests/test-stubs/genieacs-mock.ts`)

Mock que simula as respostas da API NBI do GenieACS para:
- Listagem de dispositivos
- Criacao de tarefas (reboot, sync, etc.)

Ambos os stubs possuem endpoint `/health` para healthcheck.

---

## Dados de Teste

### MongoDB (`tests/test-data/mongo-init.js`)

Dados anonimizados injetados automaticamente na inicializacao do MongoDB:
- Colecao `auditLogs` com registros de exemplo
- Indices em `timestamp` e `deviceId`

### TimescaleDB (`tests/test-data/timescale-init.sql`)

Schema para metricas temporais:
- Tabelas hypertable para series temporais
- Indices de performance

---

## Scripts de Teste

Os scripts estao definidos em `Backend/package.json`:

| Comando | Descricao |
|---|---|
| `pnpm test:integration` | Rodar testes de integracao |
| `pnpm test:watch` | Rodar testes em modo watch |
| `pnpm test:env:up` | Subir containers Docker |
| `pnpm test:env:down` | Derrubar containers |
| `pnpm test:full` | Subir ambiente + testes + cleanup automatico |

O comando `test:full` utiliza `concurrently` e `wait-on` para:
1. Subir os containers Docker
2. Aguardar healthchecks de todos os servicos
3. Iniciar o backend em modo teste
4. Executar os testes Jest
5. Derrubar os containers automaticamente

---

## Isolamento e Seguranca

- **Dados**: Anonimizados, sem informacoes reais
- **Rede**: Servicos isolados em Docker network (`tr069_test_network`)
- **Persistencia**: Dados deletados ao parar containers (`down -v`)
- **Credenciais**: Variaveis de ambiente separadas (`.env.test`), nao production

---

## Troubleshooting

### Porta 27017 ja em uso

```bash
docker ps | findstr mongo
docker stop tr069_mongo_test
```

### Porta 5433 ja em uso (TimescaleDB)

```bash
docker ps | findstr timescale
docker stop tr069_timescale_test
```

### Container nao inicia

```bash
docker-compose -f tests/docker-compose.test.yml logs -f [service-name]
```

### Testes falham por timeout

Aumente o tempo de espera no `test:full` ou execute manualmente:
```bash
pnpm test:env:up
# Aguardar 20 segundos
pnpm test:integration
pnpm test:env:down
```
