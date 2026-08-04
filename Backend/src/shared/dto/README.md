# src/shared/dto/

**⚠️ Pasta vazia atualmente.**

Reservada para **DTOs (Data Transfer Objects) compartilhados** entre múltiplos módulos — schemas Zod que são reutilizados em mais de um lugar.

---

## O que colocar aqui

### Critério para colocar aqui vs. no módulo

| Situação | Onde colocar |
|----------|-------------|
| Schema usado por UM módulo | `modules/meu-modulo/dto/` |
| Schema usado por DOIS ou MAIS módulos | `shared/dto/` |

### Exemplo esperado — DTO de paginação

```ts
// shared/dto/pagination.dto.ts
import { z } from 'zod';

export const PaginationDto = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationDtoType = z.infer<typeof PaginationDto>;
```

### Exemplo esperado — DTO de resposta padrão

```ts
// shared/dto/api-response.dto.ts
import { z } from 'zod';

export const ApiResponseDto = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.nullable(),
    message: z.string(),
    error: z.object({ code: z.string(), details: z.any() }).nullable().optional(),
  });

export const PaginatedMetaDto = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  totalPages: z.number(),
});
```

---

## Como usar esta pasta

1. Identifique schemas Zod que são importados em 2+ módulos diferentes
2. Mova-os para `shared/dto/` com nomes descritivos
3. Atualize os imports nos módulos que usam

Isso evita duplicação de schemas e centraliza a definição dos contratos de dados.
