import axios from "axios";
import ping from "ping";
import { env } from "../../config/env.config";

export interface SinglePingSample {
    alive: boolean;
    time: number;
}

export interface HostConnectivityResult {
    alive: boolean;
    latency: number;
    packetLoss: number;
}

interface ProbeEndpointResponse {
    alive?: unknown;
    time?: unknown;
}

function summarizeSamples(samples: SinglePingSample[], count: number): HostConnectivityResult {
    const successful = samples.filter(sample => sample.alive);
    if (successful.length === 0) {
        return {
            alive: false,
            latency: 999,
            packetLoss: 100,
        };
    }

    const totalTime = successful.reduce((sum, sample) => sum + sample.time, 0);
    return {
        alive: true,
        latency: Math.round(totalTime / successful.length),
        packetLoss: ((count - successful.length) / count) * 100,
    };
}

export async function probeSinglePing(host: string, timeoutSec = 2): Promise<SinglePingSample> {
    try {
        const result = await ping.promise.probe(host, { timeout: timeoutSec });
        const numericTime =
            typeof result.time === "number" && Number.isFinite(result.time) ? result.time : Number(result.time);
        return {
            alive: Boolean(result.alive),
            time: result.alive && Number.isFinite(numericTime) ? numericTime : 0,
        };
    } catch {
        return { alive: false, time: 0 };
    }
}

async function probeViaGenieGateway(
    host: string,
    count: number,
    timeoutSec: number,
): Promise<SinglePingSample[] | null> {
    if (!env.GENIEACS_URL) return null;

    const baseUrl = env.GENIEACS_URL.replace(/\/+$/, "");
    try {
        const responses = await Promise.all(
            Array.from({ length: count }, () =>
                axios.get<ProbeEndpointResponse>(`${baseUrl}/__probe`, {
                    params: { host, timeout: timeoutSec },
                    timeout: (timeoutSec + 2) * 1000,
                }),
            ),
        );

        const samples: SinglePingSample[] = [];
        for (const response of responses) {
            const payload = response.data;
            if (!payload || typeof payload.alive !== "boolean") {
                return null;
            }
            const rawTime = typeof payload.time === "number" && Number.isFinite(payload.time) ? payload.time : 0;
            samples.push({
                alive: payload.alive,
                time: payload.alive ? rawTime : 0,
            });
        }
        return samples;
    } catch {
        return null;
    }
}

export async function probeHostConnectivity(
    host: string,
    count = 3,
    timeoutSec = 2,
): Promise<HostConnectivityResult> {
    const safeCount = Math.max(1, count);
    const directSamples = await Promise.all(
        Array.from({ length: safeCount }, () => probeSinglePing(host, timeoutSec)),
    );
    const directSummary = summarizeSamples(directSamples, safeCount);
    if (directSummary.alive) {
        return directSummary;
    }

    const gatewaySamples = await probeViaGenieGateway(host, safeCount, timeoutSec);
    if (gatewaySamples) {
        return summarizeSamples(gatewaySamples, safeCount);
    }

    return directSummary;
}
