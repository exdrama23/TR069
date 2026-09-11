import http from 'http';
import { env } from './config/env.config';
import logger from './core/logger/logger';
import { registerDependencies } from './core/di/register';
import connectDB from './infra/database/connection';
import { createSocketServer } from './core/sockets';
import { startScheduledTasks } from './tasks/index';
import { createApp } from './app';
import { registerWorkers } from './workers';
import { registerAuditSubscriber } from './core/events/subscribers/audit.subscriber';
import { registerSocketSubscriber } from './core/events/subscribers/socket.subscriber';

/**
 * Bootstrap do servidor — Fase 4
 *
 * Separa `index.ts` monolítico (136 linhas) em:
 * - app.ts      → cria Express app (testável sem I/O)
 * - workers.ts  → registra BullMQ workers (desacoplado)
 * - server.ts   → orquestra DI, DB, tasks, HTTP, Socket.io
 *
 * Permite `import { createApp } from './app'` em testes sem subir workers/DB.
 */
export async function bootstrap(): Promise<{ app: ReturnType<typeof createApp>; server: http.Server }> {
  registerDependencies();
  await connectDB();
  startScheduledTasks();

  // Workers após DB/Redis prontos; ignora falha em teste sem Redis
  if (process.env.NODE_ENV !== 'test') {
    try {
      await registerWorkers();
      logger.info('BullMQ workers registered');
    } catch (error) {
      logger.warn({ error }, 'Workers failed to register — continuing without queues');
    }
  }

  const app = createApp();
  const server = http.createServer(app);
  const io = createSocketServer(server);
  logger.info('Socket.io server initialized');

  // Fase 5 — EventBus subscribers (desacopla AuditLog e Socket.io de services/workers)
  try {
    registerAuditSubscriber();
    registerSocketSubscriber();
    logger.info('EventBus subscribers registered (audit, socket)');
  } catch (error) {
    logger.warn({ error }, 'EventBus subscribers failed — continuing without domain events');
  }

  server.listen(env.PORT, () => {
    logger.info(`Server running on port ${env.PORT}`);
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.error({ reason, promise }, 'Unhandled Rejection at Promise');
  });

  process.on('uncaughtException', (error) => {
    logger.error({ error }, 'Uncaught Exception thrown');
    process.exit(1);
  });

  return { app, server };
}
