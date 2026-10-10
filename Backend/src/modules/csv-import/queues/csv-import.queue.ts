import { Queue } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerQueue } from "../../../infra/queues/registry";

export const csvImportQueue = new Queue("csv-import-queue", {
    connection: redisConfig,
    defaultJobOptions: {
        attempts: 2,
        backoff: {
            type: "exponential",
            delay: 10000,
        },
        // Mantém concluídos por 1h para a tela de progresso consultar o resultado.
        removeOnComplete: { age: 3600 },
        removeOnFail: false,
    },
});

registerQueue(csvImportQueue);
