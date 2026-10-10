import { injectable, inject } from "tsyringe";
import { GenieNbiAdapter } from "../../../integrations/genieacs/genie-nbi.adapter";
import { eventBus, createDomainEvent } from "../../../core/events/event-bus";
import { DomainEventTypes } from "../../../core/events/domain-events";
import type { RpcExecutedPayload, AuditLogPayload } from "../../../core/events/domain-events";
import { ForbiddenError, NotFoundError, ValidationError } from "../../../core/utils/errorClasses";

@injectable()
export class RpcService {
    constructor(@inject(GenieNbiAdapter) private readonly genie: GenieNbiAdapter) {}
    static readonly VALID_WRITE_PREFIXES = [
        "Device.WiFi.",
        "InternetGatewayDevice.LANDevice.1.WLANConfiguration.",
        "Device.IP.Diagnostics.",
        "InternetGatewayDevice.IPPingDiagnostics.",
        "InternetGatewayDevice.TraceRouteDiagnostics.",
        "Device.Ethernet.",
        "InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.",
        "Device.Hosts.",
        "InternetGatewayDevice.LANDevice.1.Hosts.",
    ];

    static readonly BLOCKED_PREFIXES = [
        "Device.DeviceInfo.",
        "InternetGatewayDevice.DeviceInfo.",
        "Device.ManagementServer.",
        "InternetGatewayDevice.ManagementServer.",
        "Device.X_",
        "InternetGatewayDevice.X_",
        "Device.Users.",
        "InternetGatewayDevice.UserInterface.",
        "Device.Services.VoiceService.",
        "InternetGatewayDevice.Services.VoiceService.",
    ];

    static readonly ALLOWED_RPCS = [
        "setParameterValues",
        "getParameterValues",
        "refreshObject",
        "reboot",
        "addObject",
        "deleteObject",
        "download",
        "upload",
    ];

    private isBlocked(path: string): boolean {
        return RpcService.BLOCKED_PREFIXES.some(p => path.startsWith(p));
    }

    private isAllowedWrite(path: string): boolean {
        return RpcService.VALID_WRITE_PREFIXES.some(p => path.startsWith(p));
    }

    private sanitizeParams(params: unknown): string {
        if (!params) return "";
        try {
            return JSON.stringify(params).replace(/(KeyPassphrase|password|senha|pass|secret)([^"]*)/gi, "$1:***");
        } catch {
            return String(params);
        }
    }

    async getWritableParameters(deviceId: string): Promise<{
        deviceId: string;
        serialNumber: string;
        dataModel: string;
        parameters: Array<{ path: string; type: string; description: string }>;
        supportedRpcs: Array<{
            rpc: string;
            params: Record<string, string>;
            description: string;
        }>;
        documentation: string;
    }> {
        if (!deviceId) throw new ValidationError("Device ID is required");

        const device = (await this.genie.getDevices({ _id: deviceId }))[0];
        if (!device) {
            throw new NotFoundError("Device");
        }
        const isTr181 = !!device["Device"];

        const commonPaths = [
            {
                path: "Device.WiFi.SSID.1.SSID",
                type: "string",
                description: "SSID da rede 2.4GHz",
            },
            {
                path: "Device.WiFi.SSID.2.SSID",
                type: "string",
                description: "SSID da rede 5GHz",
            },
            {
                path: "Device.WiFi.AccessPoint.1.Security.KeyPassphrase",
                type: "string",
                description: "Senha Wi-Fi 2.4GHz",
            },
            {
                path: "Device.WiFi.AccessPoint.2.Security.KeyPassphrase",
                type: "string",
                description: "Senha Wi-Fi 5GHz",
            },
            {
                path: "Device.WiFi.AccessPoint.1.SSIDAdvertisementEnabled",
                type: "boolean",
                description: "Ocultar SSID 2.4GHz (Modo invisível)",
            },
            {
                path: "Device.WiFi.AccessPoint.2.SSIDAdvertisementEnabled",
                type: "boolean",
                description: "Ocultar SSID 5GHz (Modo invisível)",
            },
            {
                path: "Device.WiFi.Radio.1.Channel",
                type: "unsignedInt",
                description: "Canal fixo 2.4GHz (desative AutoChannelEnable primeiro)",
            },
            {
                path: "Device.WiFi.Radio.2.Channel",
                type: "unsignedInt",
                description: "Canal fixo 5GHz (desative AutoChannelEnable primeiro)",
            },
        ];

        const legacyPaths = [
            {
                path: "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID",
                type: "string",
                description: "SSID 2.4GHz",
            },
            {
                path: "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID",
                type: "string",
                description: "SSID 5GHz",
            },
            {
                path: "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.KeyPassphrase",
                type: "string",
                description: "Senha 2.4GHz",
            },
            {
                path: "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.KeyPassphrase",
                type: "string",
                description: "Senha 5GHz",
            },
            {
                path: "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable",
                type: "boolean",
                description: "Ligar/Desligar Wi-Fi 2.4GHz",
            },
            {
                path: "InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable",
                type: "boolean",
                description: "Ligar/Desligar Wi-Fi 5GHz",
            },
        ];

        return {
            deviceId,
            serialNumber: device.DeviceID?.SerialNumber || "N/A",
            dataModel: isTr181 ? "TR-181" : "TR-098",
            parameters: isTr181 ? commonPaths : legacyPaths,
            supportedRpcs: [
                {
                    rpc: "setParameterValues",
                    params: { parameter: "string", value: "any" },
                    description: "Alterar um parâmetro do dispositivo",
                },
                {
                    rpc: "getParameterValues",
                    params: { parameters: "string[]" },
                    description: "Ler parâmetros do dispositivo",
                },
                {
                    rpc: "refreshObject",
                    params: { objectName: "string" },
                    description: "Atualizar objeto específico",
                },
                { rpc: "reboot", params: {}, description: "Reiniciar o dispositivo" },
                {
                    rpc: "addObject",
                    params: { objectName: "string" },
                    description: "Adicionar nova instância de objeto",
                },
                {
                    rpc: "deleteObject",
                    params: { objectName: "string" },
                    description: "Remover instância de objeto",
                },
                {
                    rpc: "download",
                    params: { url: "string", fileType: "string (opcional)" },
                    description: "Download de firmware/config para CPE",
                },
                {
                    rpc: "upload",
                    params: {
                        fileType: "string (opcional)",
                        fileName: "string (opcional)",
                    },
                    description: "Upload de config/log da CPE",
                },
            ],
            documentation: "Formato novo: { deviceId, rpc, params? }. Formato legado: { deviceId, parameter, value? }",
        };
    }

    async setParameter(
        deviceId: string,
        parameter: string,
        value: unknown,
        userEmail: string,
    ): Promise<{
        message: string;
        parameter: string;
        rpc: string;
        status: string;
    }> {
        if (!deviceId || !parameter) throw new ValidationError("deviceId e parameter são obrigatórios");

        if (this.isBlocked(parameter)) {
            throw new ForbiddenError(
                `Parâmetro bloqueado por segurança: ${parameter}. Não é permitido alterar parâmetros de gerenciamento, firmware, usuários ou específicos de fabricante.`,
            );
        }

        if (!this.isAllowedWrite(parameter)) {
            throw new ForbiddenError(
                `Parâmetro não permitido: ${parameter}. Use apenas parâmetros de Wi-Fi, rede, diagnóstico ou hosts.`,
            );
        }

        try {
            const result = await this.genie.setParameter(deviceId, parameter, String(value));

            await eventBus.publish(
                createDomainEvent<RpcExecutedPayload>(DomainEventTypes.RpcExecuted, deviceId, {
                    deviceId,
                    rpc: "setParameterValues",
                    params: { parameter, value },
                    result,
                    userEmail: userEmail || "unknown",
                }),
            );

            return {
                message: "Comando TR-069 enviado",
                parameter,
                rpc: "setParameterValues",
                status: result.status,
            };
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : String(error);

            await eventBus.publish(
                createDomainEvent<AuditLogPayload>(DomainEventTypes.AuditLog, deviceId, {
                    deviceId,
                    serialNumber: "Custom",
                    action: "Custom TR-069 Command",
                    details: `Falha setParameterValues: ${parameter} - ${msg}`,
                    user: userEmail || "unknown",
                    status: "Falha",
                }),
            );

            throw error;
        }
    }

    async executeRpc(
        deviceId: string,
        rpc: string,
        params: unknown,
        userEmail: string,
    ): Promise<{ message: string; rpc: string; result: unknown }> {
        if (!deviceId || !rpc) throw new ValidationError("deviceId e rpc são obrigatórios");

        if (!RpcService.ALLOWED_RPCS.includes(rpc)) {
            throw new ValidationError(`RPC não suportado: ${rpc}`, {
                allowed: RpcService.ALLOWED_RPCS,
            });
        }

        const p = (params ?? {}) as Record<string, unknown>;

        const handlers: Record<string, () => Promise<unknown>> = {
            reboot: async () => this.genie.reboot(deviceId),

            refreshObject: async () => {
                const objectName = (p.objectName as string) || "";
                return this.genie.refreshObject(deviceId, objectName);
            },

            setParameterValues: async () => {
                const parameter =
                    (p.parameter as string) ||
                    (((p.parameterValues as unknown[])?.[0] as unknown[])?.[0] as string | undefined);
                const value = (p.value as unknown) ?? ((p.parameterValues as unknown[])?.[0] as unknown[])?.[1];
                if (!parameter) throw new ValidationError('Parâmetro "parameter" é obrigatório');

                if (this.isBlocked(parameter)) throw new ForbiddenError(`Parâmetro bloqueado: ${parameter}`);
                if (!this.isAllowedWrite(parameter)) throw new ForbiddenError(`Parâmetro não permitido: ${parameter}`);

                return this.genie.setParameter(deviceId, parameter, String(value));
            },

            getParameterValues: async () => {
                const parameters = p.parameters as unknown;
                if (!Array.isArray(parameters) || parameters.length === 0) {
                    throw new ValidationError('"params.parameters" deve ser um array de paths');
                }
                return this.genie.getParameterValuesRaw(deviceId, parameters as string[]);
            },

            addObject: async () => {
                const objectName = p.objectName as string | undefined;
                if (!objectName) throw new ValidationError('"params.objectName" é obrigatório');
                if (this.isBlocked(objectName)) throw new ForbiddenError(`Caminho bloqueado: ${objectName}`);
                return this.genie.addObject(deviceId, objectName);
            },

            deleteObject: async () => {
                const objectName = p.objectName as string | undefined;
                if (!objectName) throw new ValidationError('"params.objectName" é obrigatório');
                if (this.isBlocked(objectName)) throw new ForbiddenError(`Caminho bloqueado: ${objectName}`);
                return this.genie.deleteObject(deviceId, objectName);
            },

            download: async () => {
                const url = p.url as string | undefined;
                const fileType = (p.fileType as string) || "1 Firmware Upgrade Image";
                if (!url) throw new ValidationError('"params.url" é obrigatório');

                const allowedFileTypes = [
                    "1 Firmware Upgrade Image",
                    "3 Vendor Configuration File",
                    "9 Vendor Log File",
                ];
                if (!allowedFileTypes.includes(fileType)) {
                    throw new ValidationError(
                        `fileType inválido: ${fileType}. Permitidos: ${allowedFileTypes.join(", ")}`,
                    );
                }
                return this.genie.createTask(deviceId, {
                    name: "download",
                    url,
                    fileType,
                });
            },

            upload: async () => {
                const fileType = (p.fileType as string) || "1 Vendor Configuration File";
                const fileName = (p.fileName as string) || `backup-${deviceId}-${Date.now()}.xml`;

                const allowedFileTypes = ["1 Vendor Configuration File", "9 Vendor Log File"];
                if (!allowedFileTypes.includes(fileType)) {
                    throw new ValidationError(
                        `fileType inválido: ${fileType}. Permitidos: ${allowedFileTypes.join(", ")}`,
                    );
                }
                return this.genie.createTask(deviceId, {
                    name: "upload",
                    fileType,
                    file: fileName,
                });
            },
        };

        const handler = handlers[rpc];
        if (!handler) {
            throw new ValidationError(`RPC "${rpc}" não implementado`);
        }

        try {
            const result = await handler();

            await eventBus.publish(
                createDomainEvent<RpcExecutedPayload>(DomainEventTypes.RpcExecuted, deviceId, {
                    deviceId,
                    rpc,
                    params,
                    result,
                    userEmail: userEmail || "unknown",
                }),
            );

            return { message: `RPC ${rpc} executado`, rpc, result };
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : String(error);
            // Não duplicar log se já for AppError de validação/forbidden que ainda não foi auditado — audita como Falha
            await eventBus.publish(
                createDomainEvent<AuditLogPayload>(DomainEventTypes.AuditLog, deviceId, {
                    deviceId,
                    serialNumber: "Custom",
                    action: `TR-069 RPC: ${rpc}`,
                    details: `Falha ${rpc}: ${msg}`,
                    user: userEmail || "unknown",
                    status: "Falha",
                }),
            );

            throw error;
        }
    }
}

export default RpcService;
