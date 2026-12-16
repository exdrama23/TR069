import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import ping from "ping";
import { env } from "../../config/env.config";
import { probeHostConnectivity } from "./icmp-probe";

describe("icmp-probe", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("usa ping direto quando o host responde ao ICMP local", async () => {
        const probeSpy = jest.spyOn(ping.promise, "probe").mockResolvedValue({
            alive: true,
            time: 4.4,
        } as never);
        const axiosSpy = jest.spyOn(axios, "get");

        const result = await probeHostConnectivity("192.168.1.10", 3, 2);

        expect(probeSpy).toHaveBeenCalledTimes(3);
        expect(axiosSpy).not.toHaveBeenCalled();
        expect(result).toEqual({
            alive: true,
            latency: 4,
            packetLoss: 0,
        });
    });

    it("faz fallback para /__probe na rede Docker quando o ping direto falha", async () => {
        jest.spyOn(ping.promise, "probe").mockResolvedValue({
            alive: false,
            time: 0,
        } as never);
        const axiosSpy = jest.spyOn(axios, "get").mockResolvedValue({
            data: { alive: true, time: 2.6, host: "172.28.10.20" },
        } as never);

        const result = await probeHostConnectivity("172.28.10.20", 3, 2);

        const expectedBase = env.GENIEACS_URL.replace(/\/+$/, "");
        expect(axiosSpy).toHaveBeenCalledTimes(3);
        expect(axiosSpy).toHaveBeenCalledWith(`${expectedBase}/__probe`, {
            params: { host: "172.28.10.20", timeout: 2 },
            timeout: 4000,
        });
        expect(result).toEqual({
            alive: true,
            latency: 3,
            packetLoss: 0,
        });
    });

    it("retorna Offline quando nem o host nem o probe Docker respondem", async () => {
        jest.spyOn(ping.promise, "probe").mockResolvedValue({
            alive: false,
            time: 0,
        } as never);
        jest.spyOn(axios, "get").mockResolvedValue({
            data: { alive: false, time: 0, host: "172.28.10.11" },
        } as never);

        const result = await probeHostConnectivity("172.28.10.11", 3, 2);

        expect(result).toEqual({
            alive: false,
            latency: 999,
            packetLoss: 100,
        });
    });

    it("mantem Offline quando o endpoint /__probe nao existe no mock", async () => {
        jest.spyOn(ping.promise, "probe").mockResolvedValue({
            alive: false,
            time: 0,
        } as never);
        jest.spyOn(axios, "get").mockRejectedValue(new Error("Request failed with status code 404"));

        const result = await probeHostConnectivity("177.10.20.100", 3, 2);

        expect(result).toEqual({
            alive: false,
            latency: 999,
            packetLoss: 100,
        });
    });
});
