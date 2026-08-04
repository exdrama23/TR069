# src/shared/filters/

**⚠️ Pasta vazia atualmente.**

Reservada para **filtros de exceção** — mecanismos para capturar e transformar exceções antes de enviar ao cliente.

---

## Propósito

O projeto já implementa tratamento de exceção no `core/middleware/errorHandler.ts` — que é um middleware Express de 4 parâmetros que captura erros e retorna JSON padronizado.

Esta pasta existe para futura **refatoração** onde esses filtros seriam extraídos para arquivos separados, cada um responsável por um tipo de erro.

### O que poderia ir aqui:

```
shared/filters/
├── index.ts                         # Barrel exports
├── http-exception.filter.ts         # Filtro base para AppError
├── zod-exception.filter.ts          # Filtro para erros Zod
├── mongoose-exception.filter.ts     # Filtro para erros do Mongoose
└── jwt-exception.filter.ts          # Filtro para erros JWT
```

### Exemplo esperado:

```ts
// shared/filters/http-exception.filter.ts
import { Response } from 'express';
import { AppError } from '../../core/utils/errorClasses';

export function handleHttpException(res: Response, err: AppError) {
  return res.status(err.statusCode).json({
    success: false,
    data: null,
    message: err.message,
    error: {
      code: err.code,
      details: err.details ?? null,
    },
  });
}
```

### Relação com o código existente

Atualmente, toda a lógica de filtragem está em `core/middleware/errorHandler.ts`. Se no futuro você quiser testar cada filtro isoladamente ou adicionar filtros específicos para bibliotecas, você pode extrair cada `if (err instanceof ...)` para um arquivo nesta pasta.
