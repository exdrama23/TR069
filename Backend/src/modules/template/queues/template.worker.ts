import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import { emitDeviceEvent } from "../../../core/sockets";
import { TemplateService } from "../template.service";
import GenieAcsService from "../../../integrations/genieacs/genieacs.service";
import AuditLog from "../../audit/audit.model";

export const templateWorker = new Worker(
    "template-config-queue",
    async (job: Job) => {
        const { deviceId, templateId, dynamicVariables } = job.data;

        try {
            const { template, parsedParameters } = await TemplateService.buildConfig(templateId, dynamicVariables);
            logger.info({ deviceId, template: template.name }, "Aplicando Golden Config via Fila");
            const result = await GenieAcsService.applyTemplateToDevice(deviceId, parsedParameters);

            await AuditLog.create({
                deviceId,
                serialNumber: deviceId, // No Worker temos apenas o ID interno por padrão
                action: "Apply Golden Config",
                details: `Template "${template.name}" aplicado via fila. Status: ${result.detail}`,
                user: "system-worker",
                timestamp: new Date(),
            });

            return result;
        } catch (error: unknown) {
            logger.error(
                { error: error instanceof Error ? error.message : error, deviceId, templateId },
                "Erro no Worker de Template",
            );
            throw error;
        }
    },
    {
        connection: redisConfig,
        concurrency: 15, // Processa até 15 aplicações simultâneas
    },
);

templateWorker.on("completed", job => {
    logger.info({ jobId: job.id }, "Aplicação de Template concluída");
    emitDeviceEvent(job.data.deviceId, "template:config:completed", {
        jobId: job.id,
        deviceId: job.data.deviceId,
        status: "success",
    });
});

templateWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Aplicação de Template falhou");
    if (job) {
        emitDeviceEvent(job.data.deviceId, "template:config:failed", {
            jobId: job.id,
            deviceId: job.data.deviceId,
            status: "failed",
            error: err.message,
        });
    }
});

registerWorker(templateWorker);
