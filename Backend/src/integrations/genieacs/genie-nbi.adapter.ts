import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { injectable } from "tsyringe";
import { env } from "../../config/env.config";
import logger from "../../core/logger/logger";
import { CircuitBreaker } from "../../infra/resilience/circuit-breaker";
import { retry } from "../../infra/resilience/retry";
import Cpe from "../../modules/cpe/models/cpe.model";
import type { ICpeModel } from "../../modules/cpe/models/cpe.model";
import type { GenieAcsDevice } from "../../modules/cpe/types/genie-acs-device.type";
import { genieacsRequestsTotal, genieacsRequestDuration } from "../../infra/metrics/metrics.definitions";

export type DeviceLogLevel = "ERROR" | "INFO";

export interface DeviceLogEntry {
    level: DeviceLogLevel;
    message: string;
    timestamp: string;
}

export interface PresetConfiguration {
    type: string;
    [key: string]: unknown;
}

export interface GenieTaskResult {
    status: string;
    detail: string;
    data: { _id?: string } & Record<string, unknown>;
}

export interface RegisteredDevice {
    _id?: string;
    serialNumber: string;
    modelName: string;
    ipAddress?: string;
    pppoeUser?: string;
    status: string;
    genieAcsId: string | null;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface GenieFaultEntry {
    code?: string;
    message?: string;
    event?: string;
    timestamp?: string;
}

function flattenGenieTree(node: unknown, prefix: string, target: Record<string, unknown>): void {
    if (!node || typeof node !== "object" || Array.isArray(node)) return;
    const record = node as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(record, "_value")) {
        target[prefix] = record;
        return;
    }
    if (prefix && !(prefix in target)) {
        target[prefix] = record;
    }
    for (const [key, child] of Object.entries(record)) {
        if (key.startsWith("_")) continue;
        const nextPrefix = prefix ? `${prefix}.${key}` : key;
        flattenGenieTree(child, nextPrefix, target);
    }
}

export function normalizeGenieAcsDevice(raw: Record<string, unknown>): GenieAcsDevice {
    const doc: Record<string, unknown> = { ...raw };
    const rawDeviceId = raw._deviceId;
    if (!doc.DeviceID && rawDeviceId && typeof rawDeviceId === "object") {
        const devId = rawDeviceId as Record<string, unknown>;
        doc.DeviceID = {
            SerialNumber: typeof devId._SerialNumber === "string" ? devId._SerialNumber : undefined,
            ProductClass: typeof devId._ProductClass === "string" ? devId._ProductClass : undefined,
            Manufacturer: typeof devId._Manufacturer === "string" ? devId._Manufacturer : undefined,
            OUI: typeof devId._OUI === "string" ? devId._OUI : undefined,
        };
    }
    if (!doc.lastInform && raw._lastInform !== undefined) {
        doc.lastInform =
            raw._lastInform instanceof Date
                ? raw._lastInform.toISOString()
                : typeof raw._lastInform === "string"
                  ? raw._lastInform
                  : String(raw._lastInform);
    }
    if (raw.InternetGatewayDevice && typeof raw.InternetGatewayDevice === "object") {
        flattenGenieTree(raw.InternetGatewayDevice, "InternetGatewayDevice", doc);
    }
    if (raw.Device && typeof raw.Device === "object") {
        flattenGenieTree(raw.Device, "Device", doc);
    }
    return doc as unknown as GenieAcsDevice;
}

function deriveNbiOperation(method: string, url = ""): string {
    const path = url.split("?")[0] ?? "";
    const m = method.toLowerCase();
    if (m === "get" && /^\/devices\/?$/.test(path)) return "list_devices";
    if (m === "get" && /^\/devices\/[^/]+$/.test(path)) return "get_device";
    if (/\/tasks/.test(path)) return m === "post" ? "create_task" : "task";
    if (m === "delete" && /^\/devices\/[^/]+$/.test(path)) return "delete_device";
    return "other";
}

function observeNbi(config: InternalAxiosRequestConfig | undefined, ok: boolean): void {
    try {
        const operation = deriveNbiOperation(config?.method || "get", config?.url || "");
        genieacsRequestsTotal.inc({ operation, status: ok ? "success" : "error" });
        const start = (config as { __metricsStart?: bigint } | undefined)?.__metricsStart;
        if (start) {
            genieacsRequestDuration.observe({ operation }, Number(process.hrtime.bigint() - start) / 1e9);
        }
    } catch {
        return;
    }
}

@injectable()
export class GenieNbiAdapter {
    private readonly nbi: AxiosInstance;
    private readonly breaker: CircuitBreaker;

    constructor() {
        this.nbi = axios.create({
            baseURL: env.GENIEACS_URL,
            timeout: 30000,
            ...(env.GENIEACS_USER ? { auth: { username: env.GENIEACS_USER, password: env.GENIEACS_PASS || "" } } : {}),
        });

        this.breaker = new CircuitBreaker({
            failureThreshold: 5,
            resetTimeoutMs: 30000,
            halfOpenMaxCalls: 3,
        });

        this.nbi.interceptors.request.use(config => {
            (config as { __metricsStart?: bigint }).__metricsStart = process.hrtime.bigint();
            return config;
        });
        this.nbi.interceptors.response.use(
            response => {
                observeNbi(response.config, true);
                return response;
            },
            error => {
                observeNbi(error?.config, false);
                throw error;
            },
        );

        this.breaker.onStateChange((prev, next) => {
            if (next === "OPEN") {
                logger.warn(
                    { prev, next, stats: this.breaker.getStats() },
                    "GenieACS CircuitBreaker OPEN — GenieACS lento/instável",
                );
            } else if (prev === "OPEN" && next === "HALF_OPEN") {
                logger.info({ prev, next }, "GenieACS CircuitBreaker HALF_OPEN — testando recuperação");
            } else if (next === "CLOSED") {
                logger.info({ prev, next }, "GenieACS CircuitBreaker CLOSED — recuperação bem-sucedida");
            }
        });
    }

    private async withResilience<T>(fn: () => Promise<T>): Promise<T> {
        const state = this.breaker.getState();
        if (state === "OPEN") {
            logger.warn({ state, stats: this.breaker.getStats() }, "GenieACS breaker OPEN — rejeitando/fast-fail");
        }
        return this.breaker.execute(() =>
            retry(fn, {
                retries: 2,
                baseDelayMs: 200,
                maxDelayMs: 2000,
                jitter: true,
            }),
        );
    }

    private async postWithFallback(
        deviceId: string,
        payload: unknown,
        taskName: string,
        withConnectionRequest: boolean,
    ): Promise<GenieTaskResult> {
        const doPost = (useCR: boolean) => {
            const url = `/devices/${deviceId}/tasks${useCR ? "?connection_request" : ""}`;
            return this.withResilience(() => this.nbi.post(url, payload).then(r => r.data));
        };

        if (withConnectionRequest) {
            try {
                const data = await doPost(true);
                return { status: "success", detail: "Imediato", data };
            } catch (err) {
                logger.warn(
                    { deviceId, taskName, err: (err as Error).message },
                    `GenieACS ${taskName} fallback para queued`,
                );
                try {
                    const data = await doPost(false);
                    return { status: "queued", detail: "Agendado (Fallback)", data };
                } catch (queueError) {
                    logger.error({ queueError, deviceId, taskName }, `GenieACS Error [${taskName}]`);
                    throw queueError;
                }
            }
        }

        try {
            const data = await doPost(false);
            return { status: "success", detail: "Agendado", data };
        } catch (err) {
            logger.error({ err, deviceId, taskName }, `GenieACS Error [${taskName}]`);
            throw err;
        }
    }

    getBreakerStats(): { state: string; failures: number; successes: number; openCount: number; totalCalls: number } {
        const s = this.breaker.getStats();
        return {
            state: s.state,
            failures: s.failures,
            successes: s.successes,
            openCount: s.openCount,
            totalCalls: s.totalCalls,
        };
    }

    getBreakerState(): string {
        return this.breaker.getState();
    }

    getBreaker() {
        return this.breaker;
    }

    async getDevices(query: Record<string, unknown> = {}, projection?: string): Promise<GenieAcsDevice[]> {
        const params: Record<string, string> = { query: JSON.stringify(query) };
        if (projection) params.projection = projection;
        return this.withResilience(() =>
            this.nbi.get("/devices", { params }).then(r => {
                if (!Array.isArray(r.data)) return [];
                return (r.data as Record<string, unknown>[]).map(normalizeGenieAcsDevice);
            }),
        );
    }

    async getDeviceSummary(deviceId: string): Promise<GenieAcsDevice | null> {
        const devices = await this.getDevices({ _id: deviceId });
        return devices[0] || null;
    }

    async createTask(deviceId: string, task: Record<string, unknown>, connectionRequest = true) {
        return this.postWithFallback(deviceId, task, "createTask", connectionRequest);
    }

    async postTask(deviceId: string, payload: unknown, withConnectionRequest: boolean) {
        return this.postWithFallback(deviceId, payload, "postTask", withConnectionRequest);
    }

    async deleteDevice(deviceId: string): Promise<boolean> {
        try {
            await this.withResilience(() => this.nbi.delete(`/devices/${deviceId}`).then(r => r.data));
            return true;
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [deleteDevice]");
            throw err;
        }
    }

    async reboot(deviceId: string) {
        return this.postWithFallback(deviceId, { name: "reboot" }, "reboot", true);
    }

    async setParameter(deviceId: string, parameter: string, value: unknown) {
        const type =
            typeof value === "boolean" ? "xsd:boolean" : typeof value === "number" ? "xsd:unsignedInt" : "xsd:string";
        const payload = {
            name: "setParameterValues",
            parameterValues: [[parameter, value, type]],
        };
        return this.postWithFallback(deviceId, payload, "setParameter", true);
    }

    async setMultipleParameters(deviceId: string, parameterValues: ([string, unknown] | [string, unknown, string])[]) {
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
        return this.postWithFallback(deviceId, payload, "setMultipleParameters", true);
    }

    async refreshObject(deviceId: string, objectPath: string) {
        const payload = { name: "refreshObject", objectName: objectPath };
        return this.postWithFallback(deviceId, payload, "refreshObject", true);
    }

    async getConnectedDevices(deviceId: string) {
        return this.withResilience(() =>
            this.nbi
                .get("/devices", {
                    params: {
                        query: JSON.stringify({ _id: deviceId }),
                        projection: [
                            "InternetGatewayDevice.LANDevice.1.Hosts.Host.*",
                            "Device.Hosts.Host.*",
                            "InternetGatewayDevice.LANDevice.1.WLANConfiguration.*.AssociatedDevice.*",
                            "Device.WiFi.AccessPoint.*.AssociatedDevice.*",
                        ].join(","),
                    },
                })
                .then(r => {
                    const raw = r.data?.[0];
                    return raw ? (normalizeGenieAcsDevice(raw as Record<string, unknown>) as typeof raw) : null;
                }),
        );
    }

    async getDevicePorts(deviceId: string) {
        return this.withResilience(() =>
            this.nbi
                .get("/devices", {
                    params: {
                        query: JSON.stringify({ _id: deviceId }),
                        projection: [
                            "InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.*",
                            "Device.Ethernet.Interface.*",
                            "InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.*",
                            "Device.Ethernet.Link.*",
                        ].join(","),
                    },
                })
                .then(r => {
                    const raw = r.data?.[0];
                    return raw ? (normalizeGenieAcsDevice(raw as Record<string, unknown>) as typeof raw) : null;
                }),
        );
    }

    async addObject(deviceId: string, objectName: string) {
        return this.postWithFallback(deviceId, { name: "addObject", objectName }, "addObject", true);
    }

    async deleteObject(deviceId: string, objectName: string) {
        return this.postWithFallback(deviceId, { name: "deleteObject", objectName }, "deleteObject", true);
    }

    async factoryReset(deviceId: string) {
        return this.postWithFallback(deviceId, { name: "factoryReset" }, "factoryReset", true);
    }

    async getParameterValuesRaw(deviceId: string, parameters: string[]) {
        return this.withResilience(() =>
            this.nbi
                .get("/devices", {
                    params: {
                        query: JSON.stringify({ _id: deviceId }),
                        projection: parameters.join(","),
                    },
                })
                .then(r => {
                    const raw = r.data?.[0];
                    return raw ? (normalizeGenieAcsDevice(raw as Record<string, unknown>) as typeof raw) : null;
                }),
        );
    }

    async getDeviceLogs(deviceId: string): Promise<DeviceLogEntry[]> {
        try {
            return await this.withResilience(() =>
                this.nbi.get(`/faults`, { params: { query: JSON.stringify({ device: deviceId }) } }).then(r =>
                    (r.data as GenieFaultEntry[]).map(
                        (f): DeviceLogEntry => ({
                            level: f.code ? "ERROR" : "INFO",
                            message: f.message || `Event: ${f.event}`,
                            timestamp: f.timestamp || new Date().toISOString(),
                        }),
                    ),
                ),
            );
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [getDeviceLogs]");
            return [];
        }
    }

    async getDiagnosticResults(deviceId: string, projection: string[]) {
        return this.withResilience(() =>
            this.nbi
                .get("/devices", {
                    params: {
                        query: JSON.stringify({ _id: deviceId }),
                        projection: projection.join(","),
                    },
                })
                .then(r => {
                    const raw = r.data?.[0];
                    return raw ? (normalizeGenieAcsDevice(raw as Record<string, unknown>) as typeof raw) : null;
                }),
        );
    }

    private resolveNestedPath(obj: unknown, pathStr: string): unknown {
        const parts = pathStr.split(".");
        let current: unknown = obj;
        for (const part of parts) {
            if (current == null || typeof current !== "object") return undefined;
            if (!(part in current)) return undefined;
            current = (current as Record<string, unknown>)[part];
        }
        return current;
    }

    async getParameterValues(deviceId: string, parameters: string[]) {
        const device = await this.withResilience(() =>
            this.nbi
                .get("/devices", {
                    params: {
                        query: JSON.stringify({ _id: deviceId }),
                        projection: parameters.join(","),
                    },
                })
                .then(r => (r.data[0] ? normalizeGenieAcsDevice(r.data[0] as Record<string, unknown>) : null)),
        );
        if (!device) return null;
        const result: Record<string, unknown> = {};
        const flatDevice = device as unknown as Record<string, unknown>;
        for (const param of parameters) {
            const resolved = (this.resolveNestedPath(device, param) ?? flatDevice[param]) as
                | { _value?: unknown }
                | null
                | undefined;
            result[param] = resolved?._value ?? resolved ?? null;
        }
        return result;
    }

    async upgradeFirmware(deviceId: string, fileUrl: string, fileSize: number, fileName: string) {
        const payload = {
            name: "download",
            fileType: "1 Firmware Upgrade Image",
            url: fileUrl,
            fileSize,
            fileName,
        };
        logger.info({ deviceId, fileName, fileSize }, "Firmware upgrade task created");
        return this.postWithFallback(deviceId, payload, "upgradeFirmware", true);
    }

    async applyTemplateToDevice(deviceId: string, parsedParameters: Record<string, string | number | boolean>) {
        const params: [string, unknown][] = Object.entries(parsedParameters);
        logger.info({ deviceId, paramCount: params.length }, "Applying template parameters to device");
        return this.setMultipleParameters(deviceId, params);
    }

    async downloadFile(fileName: string): Promise<Buffer> {
        return this.withResilience(() =>
            this.nbi.get(`/fs/${fileName}`, { responseType: "arraybuffer" }).then(r => Buffer.from(r.data)),
        );
    }

    async requestBackup(deviceId: string, fileName: string) {
        const payload = { name: "upload", fileType: "1 Vendor Configuration File", file: fileName };
        return this.postWithFallback(deviceId, payload, "requestBackup", true);
    }

    async restoreBackup(deviceId: string, fileUrl: string, fileName: string) {
        const payload = { name: "download", file: fileName, fileType: "3 Vendor Configuration File", url: fileUrl };
        return this.postWithFallback(deviceId, payload, "restoreBackup", true);
    }

    async deleteFileFromACS(fileName: string): Promise<boolean> {
        try {
            await this.withResilience(() => this.nbi.delete(`/fs/${fileName}`).then(r => r.data));
            return true;
        } catch {
            logger.error({ fileName }, "Erro ao deletar ficheiro do GenieACS FS");
            return false;
        }
    }

    async syncPreset(name: string, weight: number, precondition: string, configurations: PresetConfiguration[]) {
        const payload = { _id: name, weight, precondition, configurations };
        return this.withResilience(() =>
            this.nbi.put(`/presets/${encodeURIComponent(name)}`, payload).then(r => r.data),
        );
    }

    async deletePreset(name: string): Promise<boolean> {
        try {
            await this.withResilience(() => this.nbi.delete(`/presets/${encodeURIComponent(name)}`).then(r => r.data));
            return true;
        } catch (err) {
            logger.error({ error: err, name }, "GenieACS Error [deletePreset]");
            throw err;
        }
    }

    async registerDevice(data: {
        serialNumber: string;
        modelName: string;
        ipAddress?: string;
        pppoeUser?: string;
    }): Promise<RegisteredDevice> {
        const doc = {
            serialNumber: data.serialNumber,
            modelName: data.modelName,
            ipAddress: data.ipAddress,
            pppoeUser: data.pppoeUser,
            status: "Pending",
        };
        const cpeRecord: ICpeModel = await Cpe.create(doc);
        logger.info({ serialNumber: data.serialNumber, id: cpeRecord._id }, "CPE criado em MongoDB");

        try {
            const responseData = (await this.withResilience(() =>
                this.nbi.post("/devices", { _id: data.serialNumber, ...data }).then(r => r.data),
            )) as { _id?: string };
            cpeRecord.genieAcsId = responseData?._id;
            cpeRecord.status = "Online";
            await cpeRecord.save();
            logger.info({ serialNumber: data.serialNumber }, "CPE registrado no GenieACS");
        } catch (acsError) {
            logger.warn(
                { error: acsError instanceof Error ? acsError.message : acsError, serialNumber: data.serialNumber },
                "GenieACS registro falhou (esperado), CPE mantém status Pending",
            );
        }

        return {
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

    async getOpticalSignal(deviceId: string): Promise<number | null> {
        try {
            const device = await this.getDeviceSummary(deviceId);
            if (!device) return null;
            const flatDevice = device as unknown as Record<string, unknown>;
            for (const path of GenieNbiAdapter.OPTICAL_PATHS) {
                const resolved = (this.resolveNestedPath(device, path) ?? flatDevice[path]) as
                    | { _value?: unknown }
                    | null
                    | undefined;
                const value = resolved?._value ?? resolved;
                if (value != null && !isNaN(Number(value))) return Number(value);
            }
            return null;
        } catch (err) {
            logger.error({ error: err, deviceId }, "GenieACS Error [getOpticalSignal]");
            return null;
        }
    }

    async createPreset(name: string, weight: number, precondition: string, configurations: PresetConfiguration[]) {
        return this.syncPreset(name, weight, precondition, configurations);
    }
}

export default GenieNbiAdapter;
