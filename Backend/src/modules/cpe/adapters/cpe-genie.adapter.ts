import { injectable, inject } from "tsyringe";
import { GenieNbiAdapter } from "../../../integrations/genieacs/genie-nbi.adapter";
import logger from "../../../core/logger/logger";
import type { GenieAcsDevice } from "../types/genie-acs-device.type";
import type { RegisteredDevice } from "../../../integrations/genieacs/genie-nbi.adapter";

@injectable()
export class CpeGenieAdapter {
    constructor(@inject(GenieNbiAdapter) private readonly genie: GenieNbiAdapter) {}

    async getDevices(query: Record<string, unknown>, projection?: string): Promise<GenieAcsDevice[]> {
        return (await this.genie.getDevices(query, projection)) as GenieAcsDevice[];
    }

    async getOpticalSignal(deviceId: string): Promise<number | null> {
        return this.genie.getOpticalSignal(deviceId);
    }

    /**
     * Batch helper para evitar N+1 de opticalSignal.
     * Faz 1 chamada NBI com query {_id: {$in: deviceIds}} + projection de OPTICAL_PATHS
     * e retorna Map<deviceId, signal>. Fallback: Map vazio em erro.
     */
    async getOpticalBatch(deviceIds: string[]): Promise<Map<string, number>> {
        if (!deviceIds || deviceIds.length === 0) return new Map<string, number>();

        try {
            const projection = GenieNbiAdapter.OPTICAL_PATHS.join(",");
            const devices = (await this.genie.getDevices({ _id: { $in: deviceIds } }, projection)) as GenieAcsDevice[];

            const out = new Map<string, number>();
            for (const device of devices) {
                for (const path of GenieNbiAdapter.OPTICAL_PATHS) {
                    const resolved = this.resolveNestedPath(device, path) as { _value?: unknown } | null | undefined;
                    const value = resolved?._value ?? resolved;
                    if (value != null && !isNaN(Number(value))) {
                        out.set(device._id as string, Number(value));
                        break;
                    }
                }
            }
            return out;
        } catch (err) {
            logger.warn(
                { err, deviceCount: deviceIds.length },
                "[CpeGenieAdapter] getOpticalBatch failed, fallback to metrics",
            );
            return new Map<string, number>();
        }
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

    async registerDevice(data: {
        serialNumber: string;
        modelName: string;
        ipAddress?: string;
        pppoeUser?: string;
    }): Promise<RegisteredDevice> {
        return this.genie.registerDevice(data);
    }

    async deleteDevice(deviceId: string): Promise<boolean> {
        return this.genie.deleteDevice(deviceId);
    }
}

export default CpeGenieAdapter;
