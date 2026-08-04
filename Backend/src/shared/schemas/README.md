# src/shared/schemas/

Schemas **Zod** que são **compartilhados entre múltiplos módulos**. Cada arquivo define um schema pequeno e reutilizável.

---

## Arquivos

### `shared/deviceId.schema.ts`

**Variáveis exportadas:**

| Nome | Tipo Zod | Descrição |
|------|----------|-----------|
| `objectId` | `z.string().length(24)` | MongoDB ObjectId válido (24 caracteres hexadecimais) |
| `optionalObjectId` | `z.string().length(24).optional()` | Opcional — para parâmetros que podem não ter ID |
| `deviceId` | igual a `objectId` com `.describe()` | O mais usado: identificador do dispositivo no GenieACS |

**Exemplo de uso:**

```ts
import { deviceId, objectId } from '../../../shared/schemas/shared/deviceId.schema';

export const meuSchema = z.object({
  id: deviceId,                          // Campo obrigatório: string de 24 chars
  outroId: objectId.optional(),          // Campo opcional
});
```

---

### `shared/pagination.schema.ts`

**Variáveis exportadas:**

| Nome | Tipo | Descrição |
|------|------|-----------|
| `paginationSchema` | `ZodObject` | Schema com `page`, `limit`, `sort`, `order` com defaults |
| `PaginationInput` | TypeScript type | Tipo inferido do schema |

**Campos do schema:**

| Campo | Tipo | Default | Descrição |
|-------|------|---------|-----------|
| `page` | `number` (coerced, positive) | `1` | Número da página |
| `limit` | `number` (coerced, 1-100) | `20` | Itens por página |
| `sort` | `string` (opcional) | — | Campo para ordenar |
| `order` | `'asc' \| 'desc'` | `'desc'` | Direção da ordenação |

**Detalhe:** `z.coerce.number()` converte automaticamente strings para números. Isso é essencial porque query params de URL são sempre strings (`?page=1` → `req.query.page` é `"1"`, não `1`).

**Exemplo de uso:**

```ts
import { paginationSchema } from '../../../shared/schemas/shared/pagination.schema';

// Estender para incluir filtros específicos:
export const getCpesSchema = paginationSchema.extend({
  productClass: z.string().optional(),
  status: z.enum(['Online', 'Offline', 'Warning']).optional(),
});
```

---

### `shared/tr069.schema.ts`

**Variáveis exportadas:**

| Nome | Tipo Zod | Descrição |
|------|----------|-----------|
| `serialNumber` | `z.string().min(1).max(64)` | Número de série do dispositivo |
| `tr069Path` | `z.string().regex(...)` | Path TR-069 válido — deve começar com `Device.` ou `InternetGatewayDevice.` |

**Exemplo de uso:**

```ts
import { tr069Path } from '../../../shared/schemas/shared/tr069.schema';

export const customRpcSchema = z.object({
  deviceId: z.string(),
  parameter: tr069Path,  // Valida que começa com Device. ou InternetGatewayDevice.
  value: z.any(),
});
```

---

## Como adicionar novo schema compartilhado

1. Crie o arquivo em `shared/schemas/shared/` (ex: `shared/schemas/shared/ip-address.schema.ts`)
2. Defina o schema com Zod:
   ```ts
   import { z } from 'zod';
   export const ipAddress = z.string().ip();
   ```
3. Importe onde precisar:
   ```ts
   import { ipAddress } from '../../../shared/schemas/shared/ip-address.schema';
   ```

## Critério para colocar aqui vs. no módulo

| Situação | Onde colocar |
|----------|-------------|
| Usado por 1 módulo | `modules/meu-modulo/dto/` |
| Usado por 2+ módulos | `shared/schemas/shared/` |
