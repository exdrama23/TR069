# src/shared/interceptors/

**⚠️ Pasta vazia atualmente.**

Reservada para **interceptors** — transformações aplicadas a requisições ou respostas de forma transversal.

---

## Propósito

Interceptors são similares a middlewares Express, mas focados em **transformar dados** (não em controlar fluxo ou segurança). Aqui você colocaria lógica como:

- Transformar `_id` para `id` em todas as respostas
- Adicionar timestamps automaticamente
- Sanitizar campos sensíveis antes de enviar
- Logar tempos de resposta

### Exemplo esperado — Transform ID:

```ts
// shared/interceptors/transform-id.interceptor.ts
import { Request, Response, NextFunction } from 'express';

export function transformIdInterceptor(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);

  res.json = function (body: any) {
    if (body && typeof body === 'object' && body.data && body.data._id) {
      body.data.id = body.data._id;
      delete body.data._id;
    }
    return originalJson(body);
  };

  next();
}
```

### Relação com o código existente

Atualmente, a transformação de dados é feita nos **mappers** de cada módulo (ex: `cpe/mappers/cpe.mapper.ts`). Se você implementar interceptors globais aqui, poderá reduzir duplicação nos mappers.

### Quando usar interceptor vs. mapper:

| Abordagem | Quando usar |
|-----------|-------------|
| **Interceptor** | Transformação genérica (ex: `_id` → `id` em **todas** as respostas) |
| **Mapper** | Transformação específica de domínio (ex: converter dados do GenieACS para `CpeEntity`) |
