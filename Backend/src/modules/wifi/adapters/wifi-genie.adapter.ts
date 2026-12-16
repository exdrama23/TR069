import axios, { AxiosError } from "axios";
import { injectable } from "tsyringe";
import { env } from "../../../config/env.config";
import logger from "../../../core/logger/logger";
import { normalizeGenieAcsDevice } from "../../../integrations/genieacs/genie-nbi.adapter";

export interface ParameterValue {
    name: string;
    value: unknown;
}

export interface GenieAcsTaskResponse {
    _id: string;
    timestamp: Date;
    name: string;
    status?: string;
    result?: Record<string, unknown>;
    parameterValues?: [string, unknown, string][];
    error?: string;
}

@injectable()
export class WifiGenieAdapter {
    private nbiUrl = env.GENIEACS_URL;
    private nbiUsername = env.GENIEACS_USER;
    private nbiPassword = env.GENIEACS_PASS;

    async setParameters(deviceId: string, parameters: ParameterValue[]): Promise<GenieAcsTaskResponse> {
        try {
            const nbiClient = axios.create({
                baseURL: this.nbiUrl,
                timeout: 30000,
                ...(this.nbiUsername && {
                    auth: {
                        username: this.nbiUsername,
                        password: this.nbiPassword,
                    },
                }),
            });

            const response = await nbiClient.post<GenieAcsTaskResponse>(
                `/devices/${deviceId}/tasks?connection_request`,
                {
                    name: "setParameterValues",
                    parameterValues: parameters.map(
                        p => [p.name, p.value, this.inferCWMPType(p.name, p.value)] as [string, unknown, string],
                    ),
                },
            );

            return response.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const axiosError = error as AxiosError<{ message?: string }>;
                const message = axiosError.response?.data?.message || axiosError.message;

                if (axiosError.response?.status === 404) {
                    throw new Error("Device not found in GenieACS");
                }

                if (axiosError.response?.status === 409) {
                    throw new Error("Device is offline or unreachable");
                }

                throw new Error(`GenieACS NBI Error: ${message}`);
            }

            throw error;
        }
    }

    async fetchRawDevice(deviceId: string): Promise<Record<string, unknown>> {
        try {
            const response = await axios.get(`${this.nbiUrl}/devices`, {
                params: {
                    query: JSON.stringify({ _id: deviceId }),
                    projection: [
                        "Device.WiFi.Radio.*",
                        "Device.WiFi.SSID.*",
                        "Device.WiFi.AccessPoint.*",
                        "InternetGatewayDevice.LANDevice.1.WLANConfiguration.*",
                    ].join(","),
                },
                ...(this.nbiUsername && {
                    auth: {
                        username: this.nbiUsername,
                        password: this.nbiPassword,
                    },
                }),
            });

            const device = response?.data?.[0];
            if (!device) throw new Error("Device not found");

            return normalizeGenieAcsDevice(device as Record<string, unknown>) as unknown as Record<string, unknown>;
        } catch (error) {
            logger.error({ error, deviceId }, "WifiGenieAdapter.fetchRawDevice failed");
            throw error;
        }
    }

    async fetchTask(deviceId: string, taskId: string): Promise<GenieAcsTaskResponse> {
        try {
            const nbiClient = axios.create({
                baseURL: this.nbiUrl,
                ...(this.nbiUsername && {
                    auth: {
                        username: this.nbiUsername,
                        password: this.nbiPassword,
                    },
                }),
            });

            const response = await nbiClient.get<GenieAcsTaskResponse>(`/devices/${deviceId}/tasks/${taskId}`);

            return response.data;
        } catch (error) {
            logger.error({ error, deviceId, taskId }, "WifiGenieAdapter.fetchTask failed");
            throw error;
        }
    }

    private inferCWMPType(path: string, value: unknown): string {
        if (typeof value === "boolean") return "xsd:boolean";
        if (typeof value === "number") {
            if (path.includes("TransmitPower") || path.includes("Channel")) return "xsd:unsignedInt";
            return "xsd:int";
        }
        return "xsd:string";
    }
}
