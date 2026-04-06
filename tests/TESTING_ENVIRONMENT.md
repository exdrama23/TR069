# 🧪 Guia Completo: Ambiente de Teste Isolado

## 📋 Visão Geral

Este documento descreve como criar um ambiente de teste **completamente isolado**, sem dados fictícios (mockdata), usando **dados reais anonimizados** e **serviços simulados**, permitindo testes realistas e reproduzíveis.

### Arquitetura do Ambiente de Teste

```
┌─────────────────────────────────────────────────────────┐
│                  Docker Compose                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐   ┌──────────────┐  ┌─────────────┐ │
│  │   Backend    │───│   MongoDB    │  │    Redis    │ │
│  │  (Node.js)   │   │   (Isolated) │  │  (Isolated) │ │
│  └──────────────┘   └──────────────┘  └─────────────┘ │
│         │                                               │
│         └──────────────────────────────────────────────┼─┐
│                                                   │     │
│  ┌────────────────────────────────────────────────┘     │
│  │                                                      │
│  │  ┌──────────────┐  ┌──────────────┐                 │
│  │  │ IXC Stub     │  │ GenieACS     │                 │
│  │  │ (Express)    │  │ Mock API     │                 │
│  │  └──────────────┘  └──────────────┘                 │
│  │                                                      │
│  └──────────────────────────────────────────────────────┘
│
└─────────────────────────────────────────────────────────┘

Dados: Snapshots anonimizados do banco de produção
```

---

## 🚀 Setup Rápido (5 minutos)

### 1. Criar arquivo `.env.test`
```bash
# Backend/.env.test
PORT=3001
MONGODB_URI=mongodb://mongo:27017/tr069_acs_test
REDIS_HOST=redis
REDIS_PORT=6379

GENIEACS_URL=http://genieacs-mock:7557
GENIEACS_USER=admin
GENIEACS_PASS=admin

IXC_URL=http://ixc-stub:3002
IXC_TOKEN=test_token

ZABBIX_SERVER=localhost
ZABBIX_PORT=10051
NODE_ENV=test
```

### 2. Subir ambiente de teste
```bash
# Na raiz do projeto
docker-compose -f docker-compose.test.yml up -d

# Aguardar 10 segundos para serviços ficarem prontos
sleep 10

# Rodar testes
pnpm test:integration
```

### 3. Limpar ambiente
```bash
docker-compose -f docker-compose.test.yml down -v
```

---

## 🐳 Docker Compose para Teste

Crie o arquivo `docker-compose.test.yml`:

```yaml
version: '3.8'

services:
  # MongoDB isolado para testes
  mongo:
    image: mongo:7
    container_name: tr069_mongo_test
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_DATABASE: tr069_acs_test
    volumes:
      - ./test-data/mongo-init.js:/docker-entrypoint-initdb.d/init.js
      - mongo_test_data:/data/db
    healthcheck:
      test: echo 'db.runCommand("ping").ok' | mongosh localhost:27017/tr069_acs_test
      interval: 5s
      timeout: 10s
      retries: 5

  # Redis isolado para testes
  redis:
    image: redis:7-alpine
    container_name: tr069_redis_test
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 10s
      retries: 5

  # Stub IXC (API mockada)
  ixc-stub:
    image: node:20-alpine
    container_name: tr069_ixc_stub_test
    working_dir: /app
    ports:
      - "3002:3002"
    volumes:
      - ./test-stubs:/app
    command: npx -y tsx ixc-stub.ts
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3002/health"]
      interval: 5s
      timeout: 10s
      retries: 5

  # Mock GenieACS
  genieacs-mock:
    image: node:20-alpine
    container_name: tr069_genieacs_mock_test
    working_dir: /app
    ports:
      - "7557:7557"
    volumes:
      - ./test-stubs:/app
    command: npx -y tsx genieacs-mock.ts
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:7557/health"]
      interval: 5s
      timeout: 10s
      retries: 5

volumes:
  mongo_test_data:

networks:
  default:
    name: tr069_test_network
```

---

## 📝 Stubs de Serviços

### IXC Stub (`test-stubs/ixc-stub.ts`)

```typescript
import express, { Request, Response } from 'express';
const app = express();

app.use(express.json());

// Simula resposta real do IXC para cliente_contrato
app.post('/cliente_contrato', (req: Request, res: Response) => {
  const { query, qtype } = req.body;
  
  // Simula busca por ID
  if (qtype === 'cliente_contrato.id') {
    return res.json({
      records: [
        {
          id: query,
          numero: `CONTRATO-${query}`,
          data_vigencia: new Date().toISOString(),
          status: 'Ativo',
          valor: 150.00,
          cliente_id: '12345'
        }
      ],
      page: 1,
      total: 1
    });
  }
  
  res.json({ records: [], page: 1, total: 0 });
});

// Simula busca de cliente por CPF
app.post('/cliente', (req: Request, res: Response) => {
  const { query, qtype } = req.body;
  
  if (qtype === 'cliente.cnpj_cpf') {
    return res.json({
      records: [
        {
          id: '12345',
          nome: 'Cliente Teste Anonimizado',
          cnpj_cpf: query,
          email: 'cliente@test.local',
          status: 'Ativo'
        }
      ],
      page: 1,
      total: 1
    });
  }
  
  res.json({ records: [], page: 1, total: 0 });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'ixc-stub' });
});

app.listen(3002, () => {
  console.log('🔌 IXC Stub rodando em http://localhost:3002');
});
```

### GenieACS Mock (`test-stubs/genieacs-mock.ts`)

```typescript
import express, { Request, Response } from 'express';
const app = express();

app.use(express.json());

// Simula listagem de devices
app.get('/devices', (req: Request, res: Response) => {
  const devices = [
    {
      _id: 'device-001',
      DeviceID: {
        Manufacturer: 'ZTEGC123456',
        SerialNumber: 'SN-001-TEST'
      },
      connected: true,
      lastInform: new Date().toISOString()
    },
    {
      _id: 'device-002',
      DeviceID: {
        Manufacturer: 'HWTC9876543',
        SerialNumber: 'SN-002-TEST'
      },
      connected: true,
      lastInform: new Date().toISOString()
    }
  ];
  
  res.json(devices);
});

// Simula reboot de device
app.post('/devices/:id/tasks', (req: Request, res: Response) => {
  const { name } = req.body;
  
  if (name === 'reboot') {
    return res.json({
      _id: `task-${Date.now()}`,
      device: req.params.id,
      name: 'reboot',
      status: 'pending',
      timestamp: new Date().toISOString()
    });
  }
  
  res.status(400).json({ error: 'Invalid task name' });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'genieacs-mock' });
});

app.listen(7557, () => {
  console.log('🔌 GenieACS Mock rodando em http://localhost:7557');
});
```

---

## 📊 Dados de Teste (Snapshot Anonimizado)

### `test-data/mongo-init.js`

```javascript
// Dados anonimizados de teste (sem dados reais)
db.createCollection('audilogs');

db.audilogs.insertMany([
  {
    _id: ObjectId(),
    action: 'device_reboot',
    deviceId: 'device-001',
    deviceName: 'CPE-ANONIMIZADO-001',
    user: 'admin@test.local',
    timestamp: new Date(),
    status: 'success',
    details: {
      command: 'reboot',
      result: 'Device rebooted successfully'
    }
  },
  {
    _id: ObjectId(),
    action: 'device_sync',
    deviceId: 'device-002',
    deviceName: 'CPE-ANONIMIZADO-002',
    user: 'admin@test.local',
    timestamp: new Date(),
    status: 'success',
    details: {
      command: 'sync',
      result: 'Parameters synchronized'
    }
  }
]);

db.audilogs.createIndex({ timestamp: -1 });
db.audilogs.createIndex({ deviceId: 1 });

console.log('✅ Dados de teste carregados');
```

---

## 🧪 Scripts de Teste

Adicione ao `Backend/package.json`:

```json
{
  "scripts": {
    "test:integration": "NODE_ENV=test tsx src/tests/integration.test.ts",
    "test:watch": "NODE_ENV=test tsx watch src/tests/integration.test.ts",
    "test:env:up": "docker-compose -f ../docker-compose.test.yml up -d && sleep 15",
    "test:env:down": "docker-compose -f ../docker-compose.test.yml down -v",
    "test:full": "pnpm test:env:up && pnpm test:integration && pnpm test:env:down"
  }
}
```

---

## 🔄 Ciclo Completo de Teste

### Passo 1: Subir ambiente
```bash
pnpm test:env:up
```

### Passo 2: Rodar testes
```bash
pnpm test:integration
```

---

## 🔐 Isolamento e Segurança

✅ **Dados**: Anonimizados, sem informações reais  
✅ **Rede**: Serviços isolados em Docker network  
✅ **Persistência**: Dados deletados ao parar containers  
✅ **Credenciais**: Variáveis de teste, not production  

---

## 🛠️ Troubleshooting

### Porta 27017 já em uso
```bash
docker ps | grep mongo
docker stop tr069_mongo_test  # parar container existente
```

---

**Agora você tem um ambiente de teste robusto, isolado e reproduzível!** 🎯
