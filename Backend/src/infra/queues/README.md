
# src/infra/queues/

**⚠️ Pasta vazia atualmente.**

Esta pasta é reservada para **definições globais de filas BullMQ** que são compartilhadas entre múltiplos módulos.

---

## O que colocar aqui

Atualmente, cada módulo define suas próprias filas dentro de `modules/*/queues/` (ex: `modules/wifi/queues/wifi.queue.ts`). Se uma fila precisar ser **compartilhada** entre módulos, sua definição deve ficar aqui.

### Exemplo esperado — fila global de notificações

```ts
// src/infra/queues/notification.queue.ts
import { Queue } from 'bullmq';
import { env } from '../../config/env.config';

export const notificationQueue = new Queue('notification-queue', {
  connection: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
```

### Worker correspondente:

```ts
// src/infra/queues/notification.worker.ts
import { Worker, Job } from 'bullmq';

export const notificationWorker = new Worker('notification-queue', async (job: Job) => {
  const { type, recipient, message } = job.data;
  // Lógica de envio (email, SMS, push)
}, {
  connection: { host: env.REDIS_HOST, port: env.REDIS_PORT },
  concurrency: 5,
});
```

### Estrutura esperada

```
infra/queues/
├── notification.queue.ts   ← Definição da fila (Queue)
├── notification.worker.ts  ← Processador da fila (Worker)
├── audit.queue.ts          ← Fila de logs de auditoria em lote
└── audit.worker.ts
```

### Quando criar fila aqui vs no módulo?

| Situação | Onde colocar |
|----------|-------------|
| Fila usada por UM módulo | `modules/meu-modulo/queues/` |
| Fila usada por VÁRIOS módulos | `infra/queues/` |
| Worker processa dados de múltiplos domínios | `infra/queues/` |

Se no futuro você precisar de uma fila que processa dados de CPE e também dispara notificações, coloque a definição aqui.
