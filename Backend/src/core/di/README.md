# src/core/di/

**Injeção de Dependência** usando a lib **tsyringe**. O container gerencia o ciclo de vida dos **repositórios** (camada de dados), garantindo que exista apenas uma instância de cada (singleton) em toda a aplicação.

---

## Arquivos

### `container.ts`

**Propósito:** Wrapper em volta do container do tsyringe. Re-exporta o container e um helper para registrar singletons.

**Variáveis exportadas:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `container` | `DependencyContainer` | Instância do container tsyringe (importada de `tsyringe`) |
| `registerSingleton` | `function` | Helper que chama `container.registerSingleton(token)` |

**Exemplo de uso:**

```ts
import { container } from './container';
import { CpeRepository } from '../../modules/cpe/cpe.repository';

container.registerSingleton(CpeRepository);
// Agora container.resolve(CpeRepository) retorna sempre a mesma instância
```

**Conceito: Singleton**
- Apenas **uma instância** de `CpeRepository` existe em toda a vida do app
- Economiza memória e garante estado consistente
- O tsyringe usa `reflect-metadata` para inspecionar os construtores

---

### `register.ts`

**Propósito:** Registro centralizado de **todos** os repositórios como singletons.

**Função exportada:**

| Nome | Descrição |
|------|-----------|
| `registerDependencies()` | Invoca `container.registerSingleton` para cada um dos 17+ repositórios |

**Repositórios registrados:**

- `CpeRepository`, `AuditRepository`, `AuthRepository`, `AutomationRepository`, `BackupRepository`
- `BulkActionRepository`, `CredentialRepository`, `FileRepository`, `FirmwareRepository`
- `MessageTemplateRepository`, `ProfileRepository`, `ProvisioningRepository`
- `ServiceDefinitionRepository`, `ServiceInstanceRepository`, `SettingsRepository`
- `TemplateRepository`, `UserRepository`

**Chamado em** `src/index.ts:41`:
```ts
registerDependencies(); // antes de tudo
connectDB();
startScheduledTasks();
```

---

### `base.repository.ts`

**Propósito:** Classe abstrata genérica que implementa operações CRUD básicas para qualquer modelo Mongoose. Elimina duplicação de código — todo repositório concreto herda esses métodos.

**Assinatura:**

```ts
export abstract class BaseRepository<T extends Document> {
  protected readonly model: Model<T>;

  constructor(model: Model<T>) { this.model = model; }
  // ... métodos
}
```

**Parâmetro genérico `T`:** Estende `Document` do Mongoose — representa o tipo do documento que o modelo gerencia.

**Métodos disponíveis:**

| Método | Parâmetros | Retorno | Descrição |
|--------|------------|---------|-----------|
| `findById(id)` | `id: string` | `Promise<T \| null>` | Busca por _id do MongoDB |
| `findOne(filter)` | `filter: QueryFilter` | `Promise<T \| null>` | Busca um documento com filtro |
| `find(filter)` | `filter: QueryFilter` (default `{}`) | `Promise<T[]>` | Lista documentos |
| `create(data)` | `data: Partial<T>` | `Promise<T>` | Cria novo documento |
| `updateById(id, update)` | `id: string`, `update: UpdateData` | `Promise<T \| null>` | Atualiza por _id, retorna novo |
| `updateOne(filter, update)` | `filter: QueryFilter`, `update: UpdateData` | `Promise<T \| null>` | Atualiza primeiro match |
| `deleteById(id)` | `id: string` | `Promise<T \| null>` | Remove por _id |
| `deleteOne(filter)` | `filter: QueryFilter` | `Promise<T \| null>` | Remove primeiro match |
| `count(filter)` | `filter: QueryFilter` | `Promise<number>` | Conta documentos |
| `exists(filter)` | `filter: QueryFilter` | `Promise<boolean>` | Verifica se existe |
| `paginate(filter, options)` | `filter`, `options: { page?, limit?, sort? }` | `Promise<PaginatedResult<T>>` | Lista paginada |

**Tipos auxiliares:**

```ts
type QueryFilter = Record<string, unknown>;
type UpdateData = Record<string, unknown>;

interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

**Exemplo de repositório concreto (`CpeRepository`):**

```ts
import { injectable } from 'tsyringe';
import { BaseRepository } from '../../core/di/base.repository';
import { ICpeModel } from './models/cpe.model';
import Cpe from './models/cpe.model';

@injectable()                          // ← Marca como disponível para DI
export class CpeRepository extends BaseRepository<ICpeModel> {
  constructor() {
    super(Cpe);                         // ← Passa o modelo Mongoose
  }

  // Métodos específicos do domínio:
  async findBySerialNumber(serialNumber: string) {
    return this.findOne({ serialNumber });
  }

  async findPending() {
    return this.find({ status: 'Pending' });
  }
}
```

---

### `index.ts`

**Propósito:** Barrel file — re-exporta o que é público para outros módulos.

```ts
export { container, registerSingleton } from './container';
export { BaseRepository } from './base.repository';
export type { PaginatedResult } from './base.repository';
```

---

## Observação importante (anti-pattern)

Atualmente, nos services, os repositórios são instanciados manualmente:

```ts
// cpe.service.ts:200
const cpeRepo = new CpeRepository(); // ← Instanciação manual!
```

Isso derrota o propósito do DI. O correto seria:

```ts
// Ideal:
const cpeRepo = container.resolve(CpeRepository);
// Ou injetar via construtor se o service também estivesse no container
```

**Como refatorar no futuro:**
1. Mover services para o container com `@injectable()`
2. Receber repositórios via construtor com `@inject()`
3. Usar `container.resolve(MeuService)` onde precisar

---

## Como modificar

- **Criar novo repositório:** crie a classe estendendo `BaseRepository<ISeuModel>`, adicione `@injectable()`, e registre em `register.ts`
- **Adicionar método genérico:** adicione em `BaseRepository` para que todos os repositórios ganhem o método automaticamente
- **Fix:** se um repositório não está sendo encontrado, verifique se ele foi registrado em `register.ts` e se o caminho do import está correto
