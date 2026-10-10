import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import GenieAcsService from "../../../integrations/genieacs/genieacs.service";
import ServiceInstance from "../models/service-instance.model";
import ServiceDefinition from "../models/service-definition.model";
import { prepareExecution } from "../script-engine/execution.service";

export const serviceWorker = new Worker(
    "service-tasks",
    async (job: Job) => {
        const { instanceId } = job.data;

        const instance = await ServiceInstance.findById(instanceId);
        if (!instance) throw new Error(`Instance ${instanceId} not found`);

        const definition = await ServiceDefinition.findById(instance.definitionId);
        if (!definition) throw new Error(`Definition ${instance.definitionId} not found`);

        instance.status = "running";
        instance.startedAt = new Date();
        instance.logs.push({ time: new Date(), message: "Processando instância..." });
        await instance.save();

        try {
            const language = definition.language || "javascript";
            const variableValues = instance.variableValues || {};

            const executionResult = prepareExecution({
                language,
                script: definition.script,
                variables: variableValues,
            });

            if (!executionResult.success) {
                for (const err of executionResult.errors) {
                    instance.logs.push({
                        time: new Date(),
                        message: `ERRO de validação (linha ${err.line}): ${err.message}`,
                    });
                }
                instance.status = "failed";
                instance.completedAt = new Date();
                instance.logs.push({ time: new Date(), message: "Instância falhou devido a erros de validação." });
                await instance.save();
                return { status: "failed", instanceId, errors: executionResult.errors };
            }

            for (const task of executionResult.tasks) {
                try {
                    const result = await GenieAcsService.setParameter(instance.deviceId, task.path, task.value);
                    instance.logs.push({
                        time: new Date(),
                        message: `✓ ${task.path} = ${task.value} (${result.detail})`,
                    });
                } catch (err: unknown) {
                    instance.logs.push({
                        time: new Date(),
                        message: `✗ ${task.path} = ${task.value} — ERRO: ${err instanceof Error ? err.message : String(err)}`,
                    });
                }
            }

            instance.status = "success";
            instance.completedAt = new Date();
            instance.logs.push({ time: new Date(), message: "Instância concluída com sucesso." });
            await instance.save();

            return { status: "success", instanceId };
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            instance.status = "failed";
            instance.completedAt = new Date();
            instance.logs.push({ time: new Date(), message: `FALHA: ${errorMessage}` });
            await instance.save();

            logger.error({ error, instanceId }, "Service Worker execution failed");
            throw error;
        }
    },
    {
        connection: redisConfig,
        concurrency: 5,
    },
);

serviceWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Service Task Job Failed");
    if (job) {
        emitDeviceEvent(job.data.deviceId, "service:failed", {
            jobId: job.id,
            deviceId: job.data.deviceId,
            status: "failed",
            error: err.message,
            instanceId: job.data.instanceId,
        });
    }
});

serviceWorker.on("completed", job => {
    logger.info({ jobId: job.id, instanceId: job.data.instanceId }, "Service Task Job Completed");
    emitDeviceEvent(job.data.deviceId, "service:completed", {
        jobId: job.id,
        deviceId: job.data.deviceId,
        status: "success",
        instanceId: job.data.instanceId,
    });
});

logger.info("Service Worker started");

registerWorker(serviceWorker);
