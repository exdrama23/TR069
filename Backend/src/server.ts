import http from "http";
import mongoose from "mongoose";
import { env } from "./config/env.config";
import logger from "./core/logger/logger";
import { registerDependencies } from "./core/di/register";
import connectDB from "./infra/database/connection";
import { metricsPool } from "./infra/database/pg";
import { closeCacheClient } from "./shared/cache/index";
import { closeQueues } from "./infra/queues/registry";
import { createSocketServer } from "./core/sockets";
import { startScheduledTasks, stopScheduledTasks } from "./tasks/index";
import { createApp } from "./app";
import { registerWorkers } from "./workers";
import { registerAuditSubscriber } from "./core/events/subscribers/audit.subscriber";
import { registerSocketSubscriber } from "./core/events/subscribers/socket.subscriber";

export async function bootstrap(): Promise<{
  app: ReturnType<typeof createApp>;
  server: http.Server;
}> {
  registerDependencies();
  await connectDB();
  startScheduledTasks();

  // Workers após DB/Redis prontos; ignora falha em teste sem Redis
  if (process.env.NODE_ENV !== "test") {
    try {
      await registerWorkers();
      logger.info("BullMQ workers registered");
    } catch (error) {
      logger.warn(
        { error },
        "Workers failed to register — continuing without queues",
      );
    }
  }

  const app = createApp();
  const server = http.createServer(app);
  const io = createSocketServer(server);
  logger.info("Socket.io server initialized");

  try {
    registerAuditSubscriber();
    registerSocketSubscriber();
    logger.info("EventBus subscribers registered (audit, socket)");
  } catch (error) {
    logger.warn(
      { error },
      "EventBus subscribers failed — continuing without domain events",
    );
  }

  server.listen(env.PORT, () => {
    logger.info(`Server running on port ${env.PORT}`);
  });

  let shuttingDown = false;

  async function shutdown(signal: string, exitCode: number): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "Encerramento gracioso iniciado");

    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        logger.warn("Timeout aguardando conexões HTTP — forçando encerramento");
      }, 30_000);
      server.close(() => {
        clearTimeout(timer);
        resolve();
      });
    }).catch((error) =>
      logger.warn({ error }, "Falha ao fechar servidor HTTP"),
    );

    try {
      stopScheduledTasks();
    } catch (error) {
      logger.warn({ error }, "Falha ao parar tarefas agendadas");
    }
    await closeQueues();
    await closeCacheClient();
    try {
      await mongoose.disconnect();
    } catch (error) {
      logger.warn({ error }, "Falha ao desconectar MongoDB");
    }
    try {
      await metricsPool.end();
    } catch (error) {
      logger.warn({ error }, "Falha ao encerrar pool TimescaleDB");
    }

    logger.info({ signal }, "Encerramento gracioso concluído");
    process.exit(exitCode);
  }

  process.on("SIGTERM", () => void shutdown("SIGTERM", 0));
  process.on("SIGINT", () => void shutdown("SIGINT", 0));

  process.on("unhandledRejection", (reason, promise) => {
    logger.error({ reason, promise }, "Unhandled Rejection at Promise");
  });

  process.on("uncaughtException", (error) => {
    logger.error({ error }, "Uncaught Exception thrown");
    void shutdown("uncaughtException", 1);
  });

  return { app, server };
}
