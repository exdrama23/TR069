import type { Queue, Worker } from "bullmq";
import logger from "../../core/logger/logger";
import { workerJobsCompleted, workerJobsFailed } from "../metrics/metrics.definitions";

/**
 * Registro central de Queues e Workers BullMQ.
 *
 * Cada arquivo `*.queue.ts` / `*.worker.ts` se registra aqui no load
 * (`registerQueue(...)` / `registerWorker(...)`). O graceful shutdown
 * (`server.ts`) fecha workers antes das filas, evitando jobs órfãos
 * e conexões ioredis que impediriam o processo de encerrar.
 */
const queues = new Set<Queue>();
const workers = new Set<Worker>();

export function registerQueue(queue: Queue): void {
    queues.add(queue);
}

export function registerWorker(worker: Worker): void {
    workers.add(worker);
    // Observabilidade centralizada: todas as filas ganham contadores
    // sem tocar nos arquivos *.worker.ts individuais.
    const queue = worker.name || "unknown";
    worker.on("completed", () => {
        try {
            workerJobsCompleted.inc({ queue });
        } catch {
            // Métrica nunca pode quebrar o worker.
        }
    });
    worker.on("failed", () => {
        try {
            workerJobsFailed.inc({ queue });
        } catch {
            // Métrica nunca pode quebrar o worker.
        }
    });
}

export async function closeQueues(): Promise<void> {
    const failures: unknown[] = [];

    for (const worker of workers) {
        try {
            await worker.close();
        } catch (error) {
            failures.push(error);
        }
    }

    for (const queue of queues) {
        try {
            await queue.close();
        } catch (error) {
            failures.push(error);
        }
    }

    workers.clear();
    queues.clear();

    if (failures.length > 0) {
        logger.warn({ count: failures.length }, "Algumas filas/workers falharam ao fechar");
    } else {
        logger.info("BullMQ queues/workers encerrados");
    }
}
