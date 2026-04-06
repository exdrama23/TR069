# 📂 Ambiente de Teste Isolado

Este diretório contém toda a infraestrutura para rodar testes isolados **sem dados fictícios (mockdata)**.

## 📁 Estrutura

```
.
├── tests/                    # Diretório central de testes na raiz
│   ├── docker-compose.test.yml # Configuração dos serviços para teste
│   ├── TESTING_ENVIRONMENT.md  # Guia completo (LEIA ISTO PRIMEIRO)
│   ├── test-stubs/           # Simuladores (IXC e GenieACS)
│   └── test-data/            # Dados anonimizados iniciais
└── Backend/
    ├── .env.test             # Variáveis de teste
    └── src/tests/
        └── integration.test.ts # Testes de integração
```

## 🚀 Começar em 3 Passos

### 1️⃣ Subir Ambiente
```bash
cd Backend
pnpm test:env:up
```

Aguarde até ver:
```
✅ IXC Stub rodando em http://localhost:3002
✅ GenieACS Mock rodando em http://localhost:7557
```

### 2️⃣ Rodar Testes
```bash
pnpm test:integration
```

Ou em modo watch:
```bash
pnpm test:watch
```

### 3️⃣ Limpar Ambiente
```bash
pnpm test:env:down
```

## 🎯 Ou Tudo de Uma Vez
```bash
pnpm test:full
# = test:env:up + test:integration + test:env:down
```

## 🔍 O Que Está Sendo Testado

- ✅ **Backend API**: endpoints GET/POST em condições reais
- ✅ **MongoDB**: dados anonimizados sem informações sensíveis
- ✅ **Redis**: fila de retry isolada
- ✅ **IXC Stub**: simula respostas da API do IXC
- ✅ **GenieACS Mock**: simula respostas da API do GenieACS

## 🐳 Serviços Docker

| Serviço | Porta | Descrição |
|---------|-------|-----------|
| `mongo` | 27017 | MongoDB com dados de teste |
| `redis` | 6379 | Redis para fila BullMQ |
| `ixc-stub` | 3002 | Simulador IXC |
| `genieacs-mock` | 7557 | Simulador GenieACS |

## 🔧 Troubleshooting

### "Porta já em uso"
```bash
docker ps | grep tr069
docker stop <container-id>
```

### "Conexão recusada"
```bash
# Aguarde mais os serviços iniciarem
sleep 20
pnpm test:integration
```

### "Verificar logs"
```bash
docker-compose -f ../tests/docker-compose.test.yml logs -f [service-name]
```

## 📖 Leia o Guia Completo

👉 [`../tests/TESTING_ENVIRONMENT.md`](../tests/TESTING_ENVIRONMENT.md) — Explicação detalhada de toda a arquitetura

---

**Status**: ✅ Pronto para uso | 🎯 Testes realistas sem mocks
