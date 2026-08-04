# src/modules/

Módulos de domínio — cada pasta representa uma área de negócio seguindo os princípios de **Domain-Driven Design (DDD)**. Cada módulo é autocontido com suas próprias rotas, controller, service, repositório, schemas, tipos e documentação OpenAPI.

---

## Estrutura padrão de um módulo

```
modules/meu-modulo/
├── meu-modulo.routes.ts       # Definição de endpoints
├── meu-modulo.controller.ts   # Handlers HTTP
├── meu-modulo.service.ts      # Lógica de negócio
├── meu-modulo.repository.ts   # Acesso a dados
├── meu-modulo.openapi.ts      # Documentação OpenAPI
├── meu-modulo.module.ts       # Barrel exports
├── dto/                       # Schemas Zod de validação
├── entities/                  # Interfaces puras do domínio
├── mappers/                   # Conversão DB → Entity
├── models/                    # Schemas Mongoose
├── types/                     # Tipos auxiliares
└── queues/                    # Filas BullMQ (se aplicável)
```

---

## Módulos existentes (21)

### Principais

| Módulo | Descrição | Arquivos-chave |
|--------|-----------|----------------|
| **`cpe/`** | Gerenciamento de dispositivos CPE (listar, criar, reboot, sync, diagnóstico, RPC customizado) | `cpe.controller.ts`, `cpe.service.ts`, `cpe.routes.ts`, `diagnostic.service.ts`, `rpc.service.ts`, `discovery.service.ts`, `location.service.ts` |
| **`auth/`** | Autenticação JWT (login, me) | `auth.controller.ts`, `auth.service.ts`, `auth.routes.ts` |
| **`wifi/`** | Configuração Wi-Fi dual-band (2.4GHz + 5GHz) com fila assíncrona BullMQ | `wifi.service.ts`, `wifi.routes.ts`, `queues/wifi.queue.ts`, `queues/wifi.worker.ts` |

### CRUD / Gerenciamento

| Módulo | Descrição | Rotas principais |
|--------|-----------|-----------------|
| **`user/`** | Gerenciamento de usuários do sistema | CRUD + níveis de acesso |
| **`audit/`** | Log de auditoria de todas as ações | Listar logs, por dispositivo |
| **`settings/`** | Configurações globais do sistema | CRUD de settings |
| **`profile/`** | Perfis de configuração de dispositivos | CRUD |
| **`credential/`** | Credenciais PPPoE e acesso | CRUD |
| **`template/`** | Templates de configuração TR-069 | CRUD + apply em massa |
| **`message-template/`** | Templates de mensagens (SMS/Email) | CRUD |
| **`file/`** | Upload/download de arquivos | List, upload, delete |

### Operações em Dispositivos

| Módulo | Descrição | Rotas principais |
|--------|-----------|-----------------|
| **`firmware/`** | Gerenciamento de firmware | List, upload, bulk update |
| **`backup/`** | Backup/restore de configuração de CPEs | List, request, restore, download URL |
| **`monitoring/`** | Monitoramento de conectividade e métricas | Summary, history, alerts |
| **`bulk-action/`** | Ações em massa (reboot, firmware, config) | Create, list, cancel |

### Automação / Integração

| Módulo | Descrição | Rotas principais |
|--------|-----------|-----------------|
| **`automation/`** | Automações baseadas em eventos/regras | CRUD, toggle, webhook |
| **`provisioning/`** | Provisionamento automático de dispositivos | Rotas de provisionamento |
| **`webhook/`** | Webhooks externos (IXC, etc) | POST para receber eventos |
| **`notification/`** | Notificações (SMS, Email, Push) | Gerenciamento de notificações |
| **`service/`** | Definições e instâncias de serviços (Internet, IPTV, Telefonia) | CRUD de definições + instâncias, validação de script |

### Visualização

| Módulo | Descrição | Rotas principais |
|--------|-----------|-----------------|
| **`map/`** | Visualização geográfica de CPEs | GET /api/map/cpes |

---

## Como criar um novo módulo

1. Crie a pasta `modules/novo-modulo/`
2. Crie os arquivos seguindo o padrão:
   - `novo-modulo.routes.ts` — defina endpoints com `applyRoute()`
   - `novo-modulo.controller.ts` — handlers HTTP com decorators
   - `novo-modulo.service.ts` — lógica de negócio
   - `novo-modulo.repository.ts` — acesso a dados (estenda `BaseRepository`)
   - `novo-modulo.openapi.ts` — documentação OpenAPI
   - `dto/` — schemas Zod para validação
   - `entities/` — interfaces do domínio
3. Registre as rotas no `src/index.ts`
4. Registre a OpenAPI no `src/core/config/openapi/index.ts`
5. Se precisar de DI, registre o repository em `src/core/di/register.ts`

---

## Como modificar um módulo existente

- **Adicionar nova rota:** (1) crie método no controller, (2) adicione rota no routes, (3) documente no openapi
- **Adicionar funcionalidade:** crie método no service, chame do controller
- **Adicionar campo no banco:** (1) adicione no Mongoose schema, (2) na interface entity, (3) no mapper, (4) no DTO se necessário
- **Fix:** siga o fluxo: rota → controller → service → repository/integration. Cada camada tem responsabilidade única
