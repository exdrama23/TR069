// Fachada legada mantida por compatibilidade: toda a resiliência mora no GenieNbiAdapter; migração dos call sites para injeção direta é tarefa futura.
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "./genie-nbi.adapter";
import type { DeviceLogEntry, GenieTaskResult, PresetConfiguration, RegisteredDevice } from "./genie-nbi.adapter";

function genie(): GenieNbiAdapter {
    return container.resolve(GenieNbiAdapter);
}

class GenieAcsService {
    static readonly OPTICAL_PATHS = GenieNbiAdapter.OPTICAL_PATHS;

    static async createTask(
        deviceId: string,
        task: Record<string, unknown>,
        connectionRequest = true,
    ): Promise<GenieTaskResult> {
        return genie().createTask(deviceId, task, connectionRequest);
    }

    static async getDeviceSummary(deviceId: string) {
        return genie().getDeviceSummary(deviceId);
    }

    static async getDevices(query: Record<string, unknown> = {}, projection?: string) {
        return genie().getDevices(query, projection);
    }

    static async reboot(deviceId: string) {
        return genie().reboot(deviceId);
    }

    static async setParameter(deviceId: string, parameter: string, value: unknown) {
        return genie().setParameter(deviceId, parameter, value);
    }

    static async setMultipleParameters(
        deviceId: string,
        parameterValues: ([string, unknown] | [string, unknown, string])[],
    ) {
        return genie().setMultipleParameters(deviceId, parameterValues);
    }

    static async refreshObject(deviceId: string, objectPath: string) {
        return genie().refreshObject(deviceId, objectPath);
    }

    static async getConnectedDevices(deviceId: string) {
        return genie().getConnectedDevices(deviceId);
    }

    static async getDevicePorts(deviceId: string) {
        return genie().getDevicePorts(deviceId);
    }

    static async addObject(deviceId: string, objectName: string) {
        return genie().addObject(deviceId, objectName);
    }

    static async deleteObject(deviceId: string, objectName: string) {
        return genie().deleteObject(deviceId, objectName);
    }

    static async factoryReset(deviceId: string) {
        return genie().factoryReset(deviceId);
    }

    static async getParameterValuesRaw(deviceId: string, parameters: string[]) {
        return genie().getParameterValuesRaw(deviceId, parameters);
    }

    static async getDeviceLogs(deviceId: string): Promise<DeviceLogEntry[]> {
        return genie().getDeviceLogs(deviceId);
    }

    static async getDiagnosticResults(deviceId: string, projection: string[]) {
        return genie().getDiagnosticResults(deviceId, projection);
    }

    static async getParameterValues(deviceId: string, parameters: string[]) {
        return genie().getParameterValues(deviceId, parameters);
    }

    static async upgradeFirmware(deviceId: string, fileUrl: string, fileSize: number, fileName: string) {
        return genie().upgradeFirmware(deviceId, fileUrl, fileSize, fileName);
    }

    static async applyTemplateToDevice(deviceId: string, parsedParameters: Record<string, string | number | boolean>) {
        return genie().applyTemplateToDevice(deviceId, parsedParameters);
    }

    static async downloadFile(fileName: string): Promise<Buffer> {
        return genie().downloadFile(fileName);
    }

    static async requestBackup(deviceId: string, fileName: string) {
        return genie().requestBackup(deviceId, fileName);
    }

    static async restoreBackup(deviceId: string, fileUrl: string, fileName: string) {
        return genie().restoreBackup(deviceId, fileUrl, fileName);
    }

    static async deleteFileFromACS(fileName: string): Promise<boolean> {
        return genie().deleteFileFromACS(fileName);
    }

    static async syncPreset(
        name: string,
        weight: number,
        precondition: string,
        configurations: PresetConfiguration[],
    ) {
        return genie().syncPreset(name, weight, precondition, configurations);
    }

    static async deletePreset(name: string) {
        return genie().deletePreset(name);
    }

    static async deleteDevice(deviceId: string) {
        return genie().deleteDevice(deviceId);
    }

    static async registerDevice(data: {
        serialNumber: string;
        modelName: string;
        ipAddress?: string;
        pppoeUser?: string;
    }): Promise<RegisteredDevice> {
        return genie().registerDevice(data);
    }

    static async getOpticalSignal(deviceId: string): Promise<number | null> {
        return genie().getOpticalSignal(deviceId);
    }
}

export default GenieAcsService;
