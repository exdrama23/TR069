import ProvisioningPreset from "./provisioning.model";
import { container } from "tsyringe";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import IxcService from "../../integrations/ixc/ixc.service";
import { TemplateService } from "../template/template.service";
import AuditLog from "../audit/audit.model";
import logger from "../../core/logger/logger";

export class ProvisioningService {
    /**
     * Sincroniza um Preset local com o motor do GenieACS
     */
    static async syncWithAcs(presetId: string) {
        const preset = await ProvisioningPreset.findById(presetId).populate("configTemplateId");
        if (!preset) throw new Error("Preset não encontrado");

        if (!preset.enabled) {
            await container.resolve(GenieNbiAdapter).deletePreset(preset.name);
            return;
        }

        const preconditionParts = Object.entries(preset.conditions).map(([key, value]) => {
            const acsKey = key.includes(".") ? key : `DeviceID.${key}`;
            return `${acsKey} = "${value}"`;
        });

        preconditionParts.push('VirtualParameters.ProvisioningStatus /= "OPERATIONAL"');

        const configurations: { type: string; [key: string]: unknown }[] = [];
        if (preset.configTemplateId) {
            configurations.push({
                type: "value",
                templateId: preset.configTemplateId.toString(),
            });
        }

        await container
            .resolve(GenieNbiAdapter)
            .syncPreset(preset.name, preset.priority, preconditionParts.join(" AND "), configurations);
    }

    /**
     * Deleta um Preset e remove do GenieACS
     */
    static async deletePreset(presetId: string) {
        const preset = await ProvisioningPreset.findById(presetId);
        if (!preset) throw new Error("Preset não encontrado");

        // Remover do GenieACS
        await container.resolve(GenieNbiAdapter).deletePreset(preset.name);

        // Remover do MongoDB
        await ProvisioningPreset.findByIdAndDelete(presetId);

        return true;
    }

    /**
     * Lógica de Processamento do Provisionamento Inicial
     * Consulta ERP (IXC) para dados reais de PPPoE e status do contrato
     */
    static async processInitialProvisioning(deviceId: string, serialNumber: string) {
        try {
            const contractData = await IxcService.getContractBySerial(serialNumber);
            if (contractData?.registros?.[0]?.status === "OPERATIONAL") {
                logger.info({ serialNumber }, "Provisionamento ignorado: CPE já está operacional no ERP");
                return;
            }

            let pppoeData = await IxcService.getPppoeCredentials(serialNumber);
            if (!pppoeData) {
                logger.warn({ serialNumber }, "IXC indisponível, usando PPPoE fallback");
                pppoeData = {
                    pppoe_user: `user_${serialNumber.toLowerCase()}`,
                    pppoe_pass: `Prov@${serialNumber.slice(-4)}`,
                    wifi_ssid: `PROVEDOR_${serialNumber.slice(-4)}`,
                    status: "PENDING",
                };
            }

            if (pppoeData.status === "OPERATIONAL") {
                logger.info({ serialNumber }, "Provisionamento ignorado: contrato já operacional via PPPoE");
                return;
            }

            const device = await container.resolve(GenieNbiAdapter).getDeviceSummary(deviceId);
            const productClass = device?.DeviceID?.ProductClass;

            const preset = await ProvisioningPreset.findOne({
                enabled: true,
                "conditions.ProductClass": productClass,
            }).sort({ priority: -1 });

            if (!preset) {
                logger.warn({ deviceId, productClass }, "Nenhum preset encontrado para o dispositivo");
                return;
            }

            const { parsedParameters } = await TemplateService.buildConfig(preset.configTemplateId.toString(), {
                pppoe_user: pppoeData.pppoe_user,
                pppoe_pass: pppoeData.pppoe_pass,
                wifi_ssid: pppoeData.wifi_ssid,
            });

            const result = await container.resolve(GenieNbiAdapter).applyTemplateToDevice(deviceId, parsedParameters);
            await AuditLog.create({
                deviceId,
                serialNumber,
                action: "Auto Provisioning",
                details: `Preset "${preset.name}" aplicado com dados do IXC. PPPoE: ${pppoeData.pppoe_user}`,
                user: "system-provisioning",
                timestamp: new Date(),
            });

            return result;
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            logger.error({ error: message, deviceId }, "Falha no Auto Provisioning");

            await AuditLog.create({
                deviceId,
                serialNumber,
                action: "Auto Provisioning Failed",
                details: `Erro: ${message}`,
                user: "system-provisioning",
                timestamp: new Date(),
            });

            throw error;
        }
    }
}
