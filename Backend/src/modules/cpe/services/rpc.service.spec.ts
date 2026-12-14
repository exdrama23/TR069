import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { RpcService } from "./rpc.service";
import type { GenieNbiAdapter } from "../../../integrations/genieacs/genie-nbi.adapter";
import { ForbiddenError, NotFoundError, ValidationError } from "../../../core/utils/errorClasses";

function makeService(): RpcService {
    return new RpcService({} as unknown as GenieNbiAdapter);
}

function makeServiceWithAdapter(adapter: Partial<GenieNbiAdapter>): RpcService {
    return new RpcService(adapter as unknown as GenieNbiAdapter);
}

describe("RpcService", () => {
    describe("allowlist", () => {
        it("should expose writable prefixes used by setParameter", () => {
            expect(RpcService.VALID_WRITE_PREFIXES).toContain("Device.WiFi.");
        });

        it("should expose blocked prefixes", () => {
            expect(RpcService.BLOCKED_PREFIXES).toContain("Device.ManagementServer.");
        });

        it("should expose allowed RPCs", () => {
            expect(RpcService.ALLOWED_RPCS).toContain("reboot");
        });
    });

    describe("setParameter", () => {
        it("should reject empty deviceId", async () => {
            const service = makeService();

            await expect(
                service.setParameter("", "Device.WiFi.Radio.1.Enable", true, "admin@isp"),
            ).rejects.toThrow(ValidationError);
        });

        it("should reject empty parameter", async () => {
            const service = makeService();

            await expect(service.setParameter("dev1", "", true, "admin@isp")).rejects.toThrow(ValidationError);
        });

        it("should reject blocked management prefix", async () => {
            const service = makeService();

            await expect(
                service.setParameter("dev1", "Device.ManagementServer.URL", "http://acs", "admin@isp"),
            ).rejects.toThrow(ForbiddenError);
        });

        it("should reject parameter outside allowed prefixes", async () => {
            const service = makeService();

            await expect(service.setParameter("dev1", "Device.LAN.SomeParam", "x", "admin@isp")).rejects.toThrow(
                "Parâmetro não permitido",
            );
        });

        it("should forward an allowed parameter to the GenieACS adapter", async () => {
            const setParameter = jest.fn<GenieNbiAdapter["setParameter"]>().mockResolvedValue({
                status: "success",
                detail: "Imediato",
                data: { _id: "task-1" },
            });
            const service = makeServiceWithAdapter({ setParameter });

            const result = await service.setParameter("dev1", "Device.WiFi.Radio.1.Enable", false, "admin@isp");

            expect(setParameter).toHaveBeenCalledWith("dev1", "Device.WiFi.Radio.1.Enable", "false");
            expect(result).toMatchObject({
                parameter: "Device.WiFi.Radio.1.Enable",
                rpc: "setParameterValues",
                status: "success",
            });
        });
    });

    describe("getWritableParameters", () => {
        it("should reject empty deviceId", async () => {
            const service = makeService();

            await expect(service.getWritableParameters("")).rejects.toThrow(ValidationError);
        });

        it("should throw NotFoundError when the device does not exist", async () => {
            const getDevices = jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([]);
            const service = makeServiceWithAdapter({ getDevices });

            await expect(service.getWritableParameters("dev1")).rejects.toThrow(NotFoundError);
            expect(getDevices).toHaveBeenCalledWith({ _id: "dev1" });
        });

        it("should return TR-181 parameters for a Device data model", async () => {
            const getDevices = jest
                .fn<GenieNbiAdapter["getDevices"]>()
                .mockResolvedValue([{ _id: "dev1", Device: {}, DeviceID: { SerialNumber: "SN-TR181" } }]);
            const service = makeServiceWithAdapter({ getDevices });

            const result = await service.getWritableParameters("dev1");

            expect(result.dataModel).toBe("TR-181");
            expect(result.serialNumber).toBe("SN-TR181");
            expect(result.parameters.map(p => p.path)).toContain("Device.WiFi.SSID.1.SSID");
        });

        it("should return TR-098 parameters for a legacy data model", async () => {
            const getDevices = jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([{ _id: "dev1" }]);
            const service = makeServiceWithAdapter({ getDevices });

            const result = await service.getWritableParameters("dev1");

            expect(result.dataModel).toBe("TR-098");
            expect(result.parameters.map(p => p.path)).toContain(
                "InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID",
            );
        });
    });

    describe("executeRpc", () => {
        it("should reject unsupported RPC names", async () => {
            const service = makeService();

            await expect(service.executeRpc("dev1", "factoryReset", {}, "admin@isp")).rejects.toThrow(ValidationError);
        });

        it("should reject empty deviceId", async () => {
            const service = makeService();

            await expect(service.executeRpc("", "reboot", {}, "admin@isp")).rejects.toThrow(ValidationError);
        });

        it("should dispatch reboot to the GenieACS adapter", async () => {
            const reboot = jest.fn<GenieNbiAdapter["reboot"]>().mockResolvedValue({
                status: "success",
                detail: "Imediato",
                data: { _id: "task-reboot" },
            });
            const service = makeServiceWithAdapter({ reboot });

            const result = await service.executeRpc("dev1", "reboot", {}, "admin@isp");

            expect(reboot).toHaveBeenCalledWith("dev1");
            expect(result).toMatchObject({ rpc: "reboot" });
        });

        it("should block setParameterValues on a management prefix", async () => {
            const service = makeService();

            await expect(
                service.executeRpc(
                    "dev1",
                    "setParameterValues",
                    { parameter: "Device.ManagementServer.URL", value: "http://acs" },
                    "admin@isp",
                ),
            ).rejects.toThrow(ForbiddenError);
        });
    });
});

