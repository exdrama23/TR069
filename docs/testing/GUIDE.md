# Guia de Teste - Ambiente Isolado

## Comecar em 3 Passos

### 1. Subir Ambiente

```bash
cd Backend
pnpm test:env:up
```

Aguarde ate ver os servicos saudaveis (healthcheck).

### 2. Rodar Testes

```bash
pnpm test:integration
```

Ou em modo watch:

```bash
pnpm test:watch
```

### 3. Limpar Ambiente

```bash
pnpm test:env:down
```

### Ou Tudo de Uma Vez

```bash
pnpm test:full
```

Este comando sobe os containers, aguarda healthchecks, executa os testes e limpa o ambiente automaticamente.

---

## O Que Esta Sendo Testado

- **Backend API**: endpoints GET/POST em condicoes reais
- **MongoDB**: dados anonimizados sem informacoes sensiveis
- **Redis**: fila de retry isolada (BullMQ)
- **TimescaleDB**: metricas temporais
- **IXC Stub**: simula respostas da API do IXC
- **GenieACS Mock**: simula respostas da API do GenieACS

## Servicos Docker

| Servico | Porta | Descricao |
|---|---|---|
| mongo | 27017 | MongoDB com dados de teste |
| redis | 6379 | Redis para fila BullMQ |
| ixc-stub | 3002 | Simulador IXC |
| genieacs-mock | 7557 | Simulador GenieACS |
| timescaledb | 5433 | TimescaleDB para metricas |

---

## Documentacao Completa

Para guia detalhado com arquitetura, stubs, dados de teste e troubleshooting, consulte:

[../../tests/TESTING_ENVIRONMENT.md](../../tests/TESTING_ENVIRONMENT.md)
