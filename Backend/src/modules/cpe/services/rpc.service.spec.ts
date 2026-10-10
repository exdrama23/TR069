import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import { RpcService } from "./rpc.service";
import type { GenieNbiAdapter } from "../../../integrations/genieacs/genie-nbi.adapter";
import { ForbiddenError, ValidationError } from "../../../core/utils/errorClasses";

function makeService(): RpcService {
    return new RpcService({} as unknown as GenieNbiAdapter);
}

describe("RpcService", () => {
    it("should reject empty deviceId", async () => {
        const service = makeService();

        await expect(service.setParameter("", "Device.WiFi.Radio.1.Enable", true, "admin@isp")).rejects.toThrow(
            ValidationError,
        );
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
});
