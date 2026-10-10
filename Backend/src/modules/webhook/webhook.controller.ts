import type { Request, Response } from "express";
import logger from "../../core/logger/logger";
import { ixcWebhookSchema } from "./dto/webhook.schema";
import { ValidationError } from "../../core/utils/errorClasses";
import { container } from "tsyringe";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { ProvisioningService } from "../provisioning/provisioning.service";

export class WebhookController {
    static async ixcWebhook(req: Request, res: Response) {
        const parsed = ixcWebhookSchema.safeParse(req.body);
        if (!parsed.success) {
            logger.warn({ errors: parsed.error.issues }, "IXC Webhook: payload inválido");
            throw new ValidationError("Payload inválido");
        }

        const data = parsed.data;
        logger.info(
            { evento: data.evento, id_contrato: data.id_contrato, serial: data.serial },
            "IXC Webhook recebido",
        );

        // Processamento baseado no tipo de evento
        const evento = data.evento?.toUpperCase();

        if ((evento === "CREATE" || evento === "UPDATE") && data.serial) {
            const result = await WebhookController.processProvisioningEvent(data.serial, data);
            res.json({
                status: "success",
                message: "Webhook received and processed",
                processing: result,
            });
            return;
        }

        if (evento === "DELETE" || evento === "SUSPEND") {
            logger.info(
                { evento, serial: data.serial, id_contrato: data.id_contrato },
                "IXC Webhook: evento de suspensão/remoção recebido (sem ação automática)",
            );
            res.json({ status: "success", message: "Webhook received", action: "acknowledged" });
            return;
        }

        // Evento desconhecido ou sem serial — apenas acknowledge
        logger.warn({ evento, serial: data.serial }, "IXC Webhook: evento não tratado ou serial ausente");
        res.json({ status: "success", message: "Webhook received (no action taken)" });
    }

    /**
     * Processa evento de provisionamento (CREATE/UPDATE)
     * Busca dispositivo no GenieACS pelo serial e dispara provisioning automático.
     * Erros são capturados internamente — sempre retorna resultado ao invés de lançar exceção,
     * para evitar que o IXC reenvie o webhook indefinidamente.
     */
    private static async processProvisioningEvent(
        serial: string,
        webhookData: { id_contrato?: string | number; id_cliente?: string | number; mac?: string },
    ): Promise<{ action: string; status: string; detail?: string }> {
        try {
            logger.info({ serial }, "Webhook: buscando dispositivo no GenieACS");
            const genieAdapter = container.resolve(GenieNbiAdapter);
            const device = await genieAdapter.getDeviceSummary(serial);

            if (!device) {
                logger.warn({ serial }, "Webhook: dispositivo não encontrado no GenieACS — provisioning ignorado");
                return { action: "provisioning_skipped", status: "device_not_found" };
            }

            const deviceId = device._id;
            logger.info(
                { serial, deviceId, id_contrato: webhookData.id_contrato },
                "Webhook: dispositivo encontrado, iniciando provisioning",
            );

            const provisioningResult = await ProvisioningService.processInitialProvisioning(deviceId, serial);

            logger.info({ serial, deviceId }, "Webhook: provisioning concluído com sucesso");

            return {
                action: "provisioning_executed",
                status: "success",
                detail: provisioningResult ? "Template aplicado" : "Sem alteração necessária",
            };
        } catch (error: unknown) {
            // Falha no provisioning — logar mas NÃO re-throw
            // O IXC receberá 200 e não precisará reenviar
            const message = error instanceof Error ? error.message : String(error);
            logger.error(
                { error: message, serial },
                "Webhook: falha no provisioning (erro capturado, 200 retornado ao IXC)",
            );

            return {
                action: "provisioning_failed",
                status: "error",
                detail: message,
            };
        }
    }
}
