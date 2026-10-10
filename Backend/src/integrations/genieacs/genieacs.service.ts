import axios from "axios";
import { env } from "../../config/env.config";
import logger from "../../core/logger/logger";
import Cpe from "../../modules/cpe/models/cpe.model";
import type { GenieFaultEntry, GenieTaskResult, PresetConfiguration } from "./genie-nbi.adapter";

const axiosConfig = {
    baseURL: env.GENIEACS_URL,
    timeout: 30000,
    ...(env.GENIEACS_USER ? { auth: { username: env.GENIEACS_USER, password: env.GENIEACS_PASS || "" } } : {}),
};

const nbi = axios.create(axiosConfig);

/**
 * Helper para executar tarefas GenieACS com fallback automatico
 * Tenta com connection_request primeiro, depois sem (agendado na fila)
 */
async function executeTaskWithFallback(deviceId: string, payload: unknown, taskName: string): Promise<GenieTaskResult> {
    try {
        const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
        return { status: "success", detail: "Imediato", data: response.data };
    } catch {
        try {
            const fallbackResponse = await nbi.post(`/devices/${deviceId}/tasks`, payload);
            return { status: "queued", detail: "Agendado (Fallback)", data: fallbackResponse.data };
        } catch (queueError) {
            logger.error({ queueError, deviceId, taskName }, `GenieACS Error [${taskName}]`);
            throw queueError;
        }
    }
}

class GenieAcsService {
    static async createTask(deviceId: string, task: Record<string, unknown>, connectionRequest = true) {
        const url = `/devices/${deviceId}/tasks${connectionRequest ? "?connection_request" : ""}`;
        try {
            const response = await nbi.post(url, task);
            return { status: "success", detail: connectionRequest ? "Imediato" : "Agendado", data: response.data };
        } catch (err) {
            if (connectionRequest) {
                const fallbackResponse = await nbi.post(`/devices/${deviceId}/tasks`, task);
                return { status: "queued", detail: "Agendado (Fallback)", data: fallbackResponse.data };
            }
            throw err;
        }
    }

    static async getDeviceSummary(deviceId: string) {
        const devices = await this.getDevices({ _id: deviceId });
        return devices[0] || null;
    }

    static async getDevices(query: Record<string, unknown> = {}, projection?: string) {
        try {
            const params: Record<string, string> = { query: JSON.stringify(query) };
            if (projection) params.projection = projection;
            const response = await nbi.get("/devices", { params });
            return response.data;
        } catch (err) {
            logger.error({ error: err, query }, "GenieACS Error [getDevices]");
            throw err;
        }
    }

    static async reboot(deviceId: string) {
        return executeTaskWithFallback(deviceId, { name: "reboot" }, "reboot");
    }

    static async setParameter(deviceId: string, parameter: string, value: unknown) {
        const type =
            typeof value === "boolean" ? "xsd:boolean" : typeof value === "number" ? "xsd:unsignedInt" : "xsd:string";
        const payload = {
            name: "setParameterValues",
            parameterValues: [[parameter, value, type]],
        };
        return executeTaskWithFallback(deviceId, payload, "setParameter");
    }

    static async setMultipleParameters(deviceId: string, parameterValues: ([string, any] | [string, any, string])[]) {
        const formattedParams = parameterValues.map(p => {
            if (p.length === 3) return p;
            const [path, value] = p;
            const type =
                typeof value === "boolean"
                    ? "xsd:boolean"
                    : typeof value === "number"
                      ? "xsd:unsignedInt"
                      : "xsd:string";
            return [path, value, type];
        });

        const payload = {
            name: "setParameterValues",
            parameterValues: formattedParams,
        };
        return executeTaskWithFallback(deviceId, payload, "setMultipleParameters");
    }

    static async refreshObject(deviceId: string, objectPath: string) {
        const payload = {
            name: "refreshObject",
            objectName: objectPath,
        };
        return executeTaskWithFallback(deviceId, payload, "refreshObject");
    }

    static async getConnectedDevices(deviceId: string) {
        try {
            const response = await nbi.get("/devices", {
                params: {
                    query: JSON.stringify({ _id: deviceId }),
                    projection: [
                        "InternetGatewayDevice.LANDevice.1.Hosts.Host.*",
                        "Device.Hosts.Host.*",
                        "InternetGatewayDevice.LANDevice.1.WLANConfiguration.*.AssociatedDevice.*",
                        "Device.WiFi.AccessPoint.*.AssociatedDevice.*",
                    ].join(","),
                },
            });
            return response.data[0] || null;
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [getConnectedDevices]");
            throw err;
        }
    }

    static async getDevicePorts(deviceId: string) {
        try {
            const response = await nbi.get("/devices", {
                params: {
                    query: JSON.stringify({ _id: deviceId }),
                    projection: [
                        "InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.*",
                        "Device.Ethernet.Interface.*",
                        "InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.*",
                        "Device.Ethernet.Link.*",
                    ].join(","),
                },
            });
            return response.data[0] || null;
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [getDevicePorts]");
            throw err;
        }
    }

    static async addObject(deviceId: string, objectName: string) {
        const payload = {
            name: "addObject",
            objectName,
        };
        return executeTaskWithFallback(deviceId, payload, "addObject");
    }

    static async deleteObject(deviceId: string, objectName: string) {
        const payload = {
            name: "deleteObject",
            objectName,
        };
        return executeTaskWithFallback(deviceId, payload, "deleteObject");
    }

    static async factoryReset(deviceId: string) {
        const payload = {
            name: "factoryReset",
        };
        return executeTaskWithFallback(deviceId, payload, "factoryReset");
    }

    static async getParameterValuesRaw(deviceId: string, parameters: string[]) {
        try {
            const response = await nbi.get("/devices", {
                params: {
                    query: JSON.stringify({ _id: deviceId }),
                    projection: parameters.join(","),
                },
            });
            return response.data[0] || null;
        } catch (err) {
            logger.error({ error: err, deviceId, parameters }, "GenieACS Error [getParameterValuesRaw]");
            throw err;
        }
    }

    static async getDeviceLogs(deviceId: string) {
        try {
            const response = await nbi.get(`/faults`, {
                params: {
                    query: JSON.stringify({ device: deviceId }),
                },
            });
            return (response.data as GenieFaultEntry[]).map(f => ({
                level: f.code ? "ERROR" : "INFO",
                message: f.message || `Event: ${f.event}`,
                timestamp: f.timestamp || new Date().toISOString(),
            }));
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [getDeviceLogs]");
            return [];
        }
    }

    static async getDiagnosticResults(deviceId: string, projection: string[]) {
        try {
            const response = await nbi.get("/devices", {
                params: {
                    query: JSON.stringify({ _id: deviceId }),
                    projection: projection.join(","),
                },
            });
            return response.data[0] || null;
        } catch (err) {
            logger.error({ error: err, deviceId, projection }, "GenieACS Error [getDiagnosticResults]");
            throw err;
        }
    }

    private static resolveNestedPath(obj: unknown, pathStr: string): unknown {
        const parts = pathStr.split(".");
        let current: unknown = obj;
        for (const part of parts) {
            if (current == null || typeof current !== "object") return undefined;
            if (!(part in current)) return undefined;
            current = (current as Record<string, unknown>)[part];
        }
        return current;
    }

    static async getParameterValues(deviceId: string, parameters: string[]) {
        try {
            const response = await nbi.get("/devices", {
                params: {
                    query: JSON.stringify({ _id: deviceId }),
                    projection: parameters.join(","),
                },
            });
            const device = response.data[0];
            if (!device) return null;
            const result: Record<string, unknown> = {};
            for (const param of parameters) {
                const resolved = this.resolveNestedPath(device, param) as { _value?: unknown } | null | undefined;
                result[param] = resolved?._value ?? resolved ?? null;
            }
            return result;
        } catch (err) {
            logger.error({ error: err, deviceId, parameters }, "GenieACS Error [getParameterValues]");
            throw err;
        }
    }

    static async upgradeFirmware(deviceId: string, fileUrl: string, fileSize: number, fileName: string) {
        const payload = {
            name: "download",
            fileType: "1 Firmware Upgrade Image",
            url: fileUrl,
            fileSize,
            fileName,
        };

        logger.info({ deviceId, fileName, fileSize }, "Firmware upgrade task created");
        return executeTaskWithFallback(deviceId, payload, "upgradeFirmware");
    }

    static async applyTemplateToDevice(deviceId: string, parsedParameters: Record<string, string | number | boolean>) {
        const params: [string, unknown][] = Object.entries(parsedParameters);

        logger.info({ deviceId, paramCount: params.length }, "Applying template parameters to device");

        return this.setMultipleParameters(deviceId, params);
    }

    static async downloadFile(fileName: string): Promise<Buffer> {
        try {
            const response = await nbi.get(`/fs/${fileName}`, { responseType: "arraybuffer" });
            return Buffer.from(response.data);
        } catch (err) {
            logger.error({ error: err, fileName }, "GenieACS Error [downloadFile]");
            throw err;
        }
    }

    /**
     * Dispara o UPLOAD da configuração atual da CPE para o ACS
     * CWMP Standard: FileType "1 Vendor Configuration File" para UPLOAD
     */
    static async requestBackup(deviceId: string, fileName: string) {
        const payload = {
            name: "upload",
            fileType: "1 Vendor Configuration File",
            file: fileName,
        };
        return executeTaskWithFallback(deviceId, payload, "requestBackup");
    }

    /**
     * Faz o DOWNLOAD (Restore) de um arquivo de configuração para a CPE
     * CWMP Standard: FileType "3 Vendor Configuration File" para DOWNLOAD
     */
    static async restoreBackup(deviceId: string, fileUrl: string, fileName: string) {
        const payload = {
            name: "download",
            file: fileName,
            fileType: "3 Vendor Configuration File",
            url: fileUrl,
        };
        return executeTaskWithFallback(deviceId, payload, "restoreBackup");
    }

    /**
     * Remove ficheiro do File Server nativo do GenieACS para poupar espaço
     */
    static async deleteFileFromACS(fileName: string) {
        try {
            await nbi.delete(`/fs/${fileName}`);
            return true;
        } catch {
            logger.error({ fileName }, "Erro ao deletar ficheiro do GenieACS FS");
            return false;
        }
    }

    /**
     * Sincroniza um Preset com o GenieACS nativo
     */
    static async syncPreset(name: string, weight: number, precondition: string, configurations: PresetConfiguration[]) {
        const payload = {
            _id: name,
            weight: weight,
            precondition: precondition,
            configurations: configurations,
        };

        try {
            const response = await nbi.put(`/presets/${encodeURIComponent(name)}`, payload);
            return response.data;
        } catch (err) {
            logger.error({ error: err, name }, "GenieACS Error [syncPreset]");
            throw err;
        }
    }

    static async deletePreset(name: string) {
        try {
            await nbi.delete(`/presets/${encodeURIComponent(name)}`);
            return true;
        } catch (err) {
            logger.error({ error: err, name }, "GenieACS Error [deletePreset]");
            throw err;
        }
    }

    static async deleteDevice(deviceId: string) {
        try {
            await nbi.delete(`/devices/${deviceId}`);
            return true;
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [deleteDevice]");
            throw err;
        }
    }

    static async registerDevice(data: {
        serialNumber: string;
        modelName: string;
        ipAddress?: string;
        pppoeUser?: string;
    }) {
        try {
            const doc = {
                serialNumber: data.serialNumber,
                modelName: data.modelName,
                ipAddress: data.ipAddress,
                pppoeUser: data.pppoeUser,
                status: "Pending",
            };
            const cpeRecord = await Cpe.create(doc);

            logger.info({ serialNumber: data.serialNumber, id: cpeRecord._id }, "CPE criado em MongoDB");

            // Registro no GenieACS é opcional
            try {
                const response = await nbi.post("/devices", {
                    _id: data.serialNumber,
                    ...data,
                });

                // Se tiver sucesso, atualizar
                cpeRecord.genieAcsId = response.data?._id;
                cpeRecord.status = "Online";
                await cpeRecord.save();

                logger.info({ serialNumber: data.serialNumber }, "CPE registrado no GenieACS");
            } catch (acsError) {
                logger.warn(
                    { error: acsError instanceof Error ? acsError.message : acsError, serialNumber: data.serialNumber },
                    "GenieACS registro falhou (esperado), CPE mantém status Pending",
                );
                // Dispositivo criado no MongoDB com status 'Pending' até conectar no GenieACS
            }

            // Retornar como objeto plano
            const result = {
                _id: cpeRecord._id?.toString(),
                serialNumber: cpeRecord.serialNumber,
                modelName: cpeRecord.modelName,
                ipAddress: cpeRecord.ipAddress,
                pppoeUser: cpeRecord.pppoeUser,
                status: cpeRecord.status,
                genieAcsId: cpeRecord.genieAcsId || null,
                createdAt: cpeRecord.createdAt,
                updatedAt: cpeRecord.updatedAt,
            };

            return result;
        } catch (err) {
            logger.error({ error: err, data }, "GenieACS Error [registerDevice]");
            throw err;
        }
    }

    static readonly OPTICAL_PATHS = [
        "Device.X_ZTE-COM_PON.Power",
        "Device.X_HW_COM_PON.Power",
        "Device.X_FiberHome_PON.Power",
        "Device.X_ASB_COM_PON.Power",
        "Device.Optical.SignalLevel",
        "Device.PON.Interface.1.Stats.OpticalSignalLevel",
        "InternetGatewayDevice.X_ZTE-COM_PON.Power",
        "InternetGatewayDevice.X_HW_COM_PON.Power",
    ];

    static async getOpticalSignal(deviceId: string): Promise<number | null> {
        try {
            const device = await this.getDeviceSummary(deviceId);
            if (!device) return null;

            for (const path of this.OPTICAL_PATHS) {
                const resolved = this.resolveNestedPath(device, path) as { _value?: unknown } | null | undefined;
                const value = resolved?._value ?? resolved;
                if (value != null && !isNaN(Number(value))) {
                    return Number(value);
                }
            }

            return null;
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [getOpticalSignal]");
            return null;
        }
    }
}

export default GenieAcsService;
