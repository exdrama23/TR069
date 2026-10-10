import "reflect-metadata";
import { injectable } from "tsyringe";
import { z } from "zod";

export enum GenieTaskType {
    SetParameterValues = "setParameterValues",
    RefreshObject = "refreshObject",
    Reboot = "reboot",
    AddObject = "addObject",
    DeleteObject = "deleteObject",
    Download = "download",
    Upload = "upload",
    FactoryReset = "factoryReset",
}

export interface GenieTask {
    name: string;
    parameterValues?: [string, unknown, string][];
    objectName?: string;
    fileType?: string;
    url?: string;
    file?: string;
    fileName?: string;
    fileSize?: number;
}

// Constantes — espelho de RpcService (fonte única aqui é a factory)

const BLOCKED_PREFIXES: readonly string[] = [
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
] as const;

const VALID_WRITE_PREFIXES: readonly string[] = [
    "Device.WiFi.",
    "InternetGatewayDevice.LANDevice.1.WLANConfiguration.",
    "Device.IP.Diagnostics.",
    "InternetGatewayDevice.IPPingDiagnostics.",
    "InternetGatewayDevice.TraceRouteDiagnostics.",
    "Device.Ethernet.",
    "InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.",
    "Device.Hosts.",
    "InternetGatewayDevice.LANDevice.1.Hosts.",
] as const;

const ALLOWED_DOWNLOAD_FILE_TYPES: readonly string[] = [
    "1 Firmware Upgrade Image",
    "3 Vendor Configuration File",
    "9 Vendor Log File",
] as const;

const ALLOWED_UPLOAD_FILE_TYPES: readonly string[] = ["1 Vendor Configuration File", "9 Vendor Log File"] as const;

// Helpers puros

function isBlocked(path: string): boolean {
    return BLOCKED_PREFIXES.some(p => path.startsWith(p));
}

function isAllowedWrite(path: string): boolean {
    return VALID_WRITE_PREFIXES.some(p => path.startsWith(p));
}

function inferCWMPType(path: string, value: unknown): string {
    if (typeof value === "boolean") return "xsd:boolean";
    if (typeof value === "number") {
        // TransmitPower / Channel exigem unsignedInt no CWMP
        if (path.includes("TransmitPower") || path.includes("Channel")) return "xsd:unsignedInt";
        // fallback genérico para números — manter compat com RpcService/GenieAcsService (unsignedInt)
        return "xsd:unsignedInt";
    }
    return "xsd:string";
}

// Zod schemas para validate()

const GenieTaskSchema = z
    .object({
        name: z.nativeEnum(GenieTaskType),
        parameterValues: z.array(z.tuple([z.string().min(1), z.unknown(), z.string().min(1)])).optional(),
        objectName: z.string().optional(),
        fileType: z.string().optional(),
        url: z.string().optional(),
        file: z.string().optional(),
        fileName: z.string().optional(),
        fileSize: z.number().optional(),
    })
    .superRefine((task, ctx) => {
        if (task.name === GenieTaskType.SetParameterValues) {
            if (!task.parameterValues || task.parameterValues.length === 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "parameterValues is required for setParameterValues",
                    path: ["parameterValues"],
                });
            } else {
                for (let i = 0; i < task.parameterValues.length; i++) {
                    const [path] = task.parameterValues[i] as [string, unknown, string];
                    if (isBlocked(path)) {
                        ctx.addIssue({
                            code: z.ZodIssueCode.custom,
                            message: `Parâmetro bloqueado por segurança: ${path}`,
                            path: ["parameterValues", i, 0],
                        });
                    } else if (!isAllowedWrite(path)) {
                        ctx.addIssue({
                            code: z.ZodIssueCode.custom,
                            message: `Parâmetro não permitido: ${path}`,
                            path: ["parameterValues", i, 0],
                        });
                    }
                }
            }
        }

        if (
            task.name === GenieTaskType.RefreshObject ||
            task.name === GenieTaskType.AddObject ||
            task.name === GenieTaskType.DeleteObject
        ) {
            if (!task.objectName || task.objectName.length === 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "objectName is required",
                    path: ["objectName"],
                });
            } else if (isBlocked(task.objectName)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `Caminho bloqueado: ${task.objectName}`,
                    path: ["objectName"],
                });
            }
        }

        if (task.name === GenieTaskType.Download) {
            if (!task.url || task.url.length === 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "url is required for download",
                    path: ["url"],
                });
            }
            if (task.fileType && !(ALLOWED_DOWNLOAD_FILE_TYPES as readonly string[]).includes(task.fileType)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `fileType inválido: ${task.fileType}. Permitidos: ${ALLOWED_DOWNLOAD_FILE_TYPES.join(", ")}`,
                    path: ["fileType"],
                });
            }
        }

        if (task.name === GenieTaskType.Upload) {
            if (task.fileType && !(ALLOWED_UPLOAD_FILE_TYPES as readonly string[]).includes(task.fileType)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `fileType inválido: ${task.fileType}. Permitidos: ${ALLOWED_UPLOAD_FILE_TYPES.join(", ")}`,
                    path: ["fileType"],
                });
            }
        }
    });

// Factory

@injectable()
export class GenieTaskFactory {
    // Expor constantes para verificação/tests sem importar RpcService
    static readonly BLOCKED_PREFIXES = BLOCKED_PREFIXES;
    static readonly VALID_WRITE_PREFIXES = VALID_WRITE_PREFIXES;
    static readonly ALLOWED_DOWNLOAD_FILE_TYPES = ALLOWED_DOWNLOAD_FILE_TYPES;
    static readonly ALLOWED_UPLOAD_FILE_TYPES = ALLOWED_UPLOAD_FILE_TYPES;

    static inferType(path: string, value: unknown): string {
        return inferCWMPType(path, value);
    }

    /**
     * Cria task setParameterValues para um único parâmetro.
     * Assinatura da spec: createSetParameter(deviceId, parameter, value)
     * deviceId é ignorado na factory pura; mantido para compatibilidade.
     * Suporta também createSetParameter(parameter, value) (sem deviceId).
     */
    static createSetParameter(
        deviceIdOrParameter: string,
        parameterOrValue: string | unknown,
        valueMaybe?: unknown,
    ): GenieTask {
        let parameter: string;
        let value: unknown;
        if (valueMaybe !== undefined) {
            // (deviceId, parameter, value)
            parameter = parameterOrValue as string;
            value = valueMaybe;
        } else {
            // (parameter, value)
            parameter = deviceIdOrParameter;
            value = parameterOrValue;
        }
        if (!parameter || parameter.trim().length === 0) throw new Error("parameter is required");
        if (isBlocked(parameter)) {
            throw new Error(
                `Parâmetro bloqueado por segurança: ${parameter}. Não é permitido alterar parâmetros de gerenciamento, firmware, usuários ou específicos de fabricante.`,
            );
        }
        if (!isAllowedWrite(parameter)) {
            throw new Error(
                `Parâmetro não permitido: ${parameter}. Use apenas parâmetros de Wi-Fi, rede, diagnóstico ou hosts.`,
            );
        }
        const type = inferCWMPType(parameter, value);
        return {
            name: GenieTaskType.SetParameterValues,
            parameterValues: [[parameter, value, type]],
        };
    }

    /**
     * Cria task setParameterValues para múltiplos parâmetros.
     * Assinatura da spec: createSetMultiple(deviceId, params)
     * Suporta também createSetMultiple(params) sem deviceId.
     */
    static createSetMultiple(
        deviceIdOrParams: string | Record<string, unknown>,
        maybeParams?: Record<string, unknown>,
    ): GenieTask {
        let params: Record<string, unknown>;
        if (typeof deviceIdOrParams === "string" && maybeParams !== undefined) {
            params = maybeParams;
        } else {
            params = deviceIdOrParams as Record<string, unknown>;
        }
        const entries = Object.entries(params);
        if (entries.length === 0) throw new Error("params is required and cannot be empty");
        const parameterValues: [string, unknown, string][] = entries.map(([path, value]) => {
            if (isBlocked(path)) {
                throw new Error(`Parâmetro bloqueado por segurança: ${path}`);
            }
            if (!isAllowedWrite(path)) {
                throw new Error(`Parâmetro não permitido: ${path}`);
            }
            return [path, value, inferCWMPType(path, value)];
        });
        return {
            name: GenieTaskType.SetParameterValues,
            parameterValues,
        };
    }

    /**
     * Alias compatível com spec original: createSetMultiple(deviceId, params)
     * deviceId é ignorado na factory pura (usado apenas no transporte).
     */
    static createSetMultipleWithDevice(_deviceId: string, params: Record<string, unknown>): GenieTask {
        return GenieTaskFactory.createSetMultiple(params);
    }

    static createReboot(): GenieTask {
        return { name: GenieTaskType.Reboot };
    }

    static createRefresh(objectName: string): GenieTask {
        if (!objectName || objectName.trim().length === 0) throw new Error("objectName is required");
        if (isBlocked(objectName)) throw new Error(`Caminho bloqueado: ${objectName}`);
        return { name: GenieTaskType.RefreshObject, objectName };
    }

    static createAddObject(objectName: string): GenieTask {
        if (!objectName || objectName.trim().length === 0) throw new Error("objectName is required");
        if (isBlocked(objectName)) throw new Error(`Caminho bloqueado: ${objectName}`);
        return { name: GenieTaskType.AddObject, objectName };
    }

    static createDeleteObject(objectName: string): GenieTask {
        if (!objectName || objectName.trim().length === 0) throw new Error("objectName is required");
        if (isBlocked(objectName)) throw new Error(`Caminho bloqueado: ${objectName}`);
        return { name: GenieTaskType.DeleteObject, objectName };
    }

    static createDownload(url: string, fileType = "1 Firmware Upgrade Image"): GenieTask {
        if (!url || url.trim().length === 0) throw new Error('"url" é obrigatório');
        if (!(ALLOWED_DOWNLOAD_FILE_TYPES as readonly string[]).includes(fileType)) {
            throw new Error(`fileType inválido: ${fileType}. Permitidos: ${ALLOWED_DOWNLOAD_FILE_TYPES.join(", ")}`);
        }
        return { name: GenieTaskType.Download, url, fileType };
    }

    static createUpload(fileType = "1 Vendor Configuration File", fileName?: string): GenieTask {
        if (!(ALLOWED_UPLOAD_FILE_TYPES as readonly string[]).includes(fileType)) {
            throw new Error(`fileType inválido: ${fileType}. Permitidos: ${ALLOWED_UPLOAD_FILE_TYPES.join(", ")}`);
        }
        const file = fileName || `backup-${Date.now()}.xml`;
        return { name: GenieTaskType.Upload, fileType, file };
    }

    static createFactoryReset(): GenieTask {
        return { name: GenieTaskType.FactoryReset };
    }

    static validate(task: GenieTask): void {
        const result = GenieTaskSchema.safeParse(task);
        if (!result.success) {
            const msg = result.error.errors.map(e => `${e.path.join(".")}: ${e.message}`).join("; ");
            throw new Error(`GenieTask validation failed: ${msg}`);
        }
    }

    createSetParameter(
        deviceIdOrParameter: string,
        parameterOrValue: string | unknown,
        valueMaybe?: unknown,
    ): GenieTask {
        if (valueMaybe !== undefined) {
            return GenieTaskFactory.createSetParameter(deviceIdOrParameter, parameterOrValue as string, valueMaybe);
        }
        return GenieTaskFactory.createSetParameter(deviceIdOrParameter, parameterOrValue);
    }

    createSetMultiple(
        deviceIdOrParams: string | Record<string, unknown>,
        maybeParams?: Record<string, unknown>,
    ): GenieTask {
        if (maybeParams !== undefined) {
            return GenieTaskFactory.createSetMultiple(deviceIdOrParams as string, maybeParams);
        }
        return GenieTaskFactory.createSetMultiple(deviceIdOrParams as Record<string, unknown>);
    }

    createSetMultipleWithDevice(_deviceId: string, params: Record<string, unknown>): GenieTask {
        return GenieTaskFactory.createSetMultiple(params);
    }

    createReboot(): GenieTask {
        return GenieTaskFactory.createReboot();
    }

    createRefresh(objectName: string): GenieTask {
        return GenieTaskFactory.createRefresh(objectName);
    }

    createAddObject(objectName: string): GenieTask {
        return GenieTaskFactory.createAddObject(objectName);
    }

    createDeleteObject(objectName: string): GenieTask {
        return GenieTaskFactory.createDeleteObject(objectName);
    }

    createDownload(url: string, fileType?: string): GenieTask {
        return GenieTaskFactory.createDownload(url, fileType);
    }

    createUpload(fileType?: string, fileName?: string): GenieTask {
        return GenieTaskFactory.createUpload(fileType, fileName);
    }

    createFactoryReset(): GenieTask {
        return GenieTaskFactory.createFactoryReset();
    }

    validate(task: GenieTask): void {
        return GenieTaskFactory.validate(task);
    }

    inferType(path: string, value: unknown): string {
        return GenieTaskFactory.inferType(path, value);
    }
}

export default GenieTaskFactory;
