import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { processCpeCwmpJob } from "./cpe-cwmp.processor";
import type { GenieNbiAdapter, GenieTaskResult } from "../../../integrations/genieacs/genie-nbi.adapter";

const okTaskResult: GenieTaskResult = {
    status: "success",
    detail: "Imediato",
    data: { _id: "task-1" },
};

describe("processCpeCwmpJob", () => {
    it("executa reboot via GenieNbiAdapter e registra auditoria", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>().mockResolvedValue(okTaskResult);
        const setMultipleParameters = jest.fn<GenieNbiAdapter["setMultipleParameters"]>();
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        const result = await processCpeCwmpJob(
            {
                id: "job-1",
                data: { action: "reboot", deviceId: "dev-1", serialNumber: "SN01", userEmail: "op@isp" },
            },
            { genieAdapter: { createTask, setMultipleParameters }, createAuditLog },
        );

        expect(createTask).toHaveBeenCalledWith("dev-1", { name: "reboot" });
        expect(createAuditLog).toHaveBeenCalledWith(
            expect.objectContaining({ action: "Reboot Device", serialNumber: "SN01", status: "Sucesso" }),
        );
        expect(result).toEqual({ status: "success", action: "reboot", detail: "Imediato" });
    });

    it("executa sync via GenieNbiAdapter", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>().mockResolvedValue(okTaskResult);
        const setMultipleParameters = jest.fn<GenieNbiAdapter["setMultipleParameters"]>();
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        await processCpeCwmpJob(
            {
                id: "job-2",
                data: { action: "sync", deviceId: "dev-2", serialNumber: "SN02", userEmail: "op@isp" },
            },
            { genieAdapter: { createTask, setMultipleParameters }, createAuditLog },
        );

        expect(createTask).toHaveBeenCalledWith("dev-2", { name: "refreshObject", objectName: "" });
    });

    it("executa ping e traceroute via setMultipleParameters", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>();
        const setMultipleParameters = jest
            .fn<GenieNbiAdapter["setMultipleParameters"]>()
            .mockResolvedValue(okTaskResult);
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        const pingParams: [string, unknown, string][] = [["Device.IP.Diagnostics.IPPing.Host", "8.8.8.8", "xsd:string"]];

        await processCpeCwmpJob(
            {
                id: "job-3",
                data: {
                    action: "ping",
                    deviceId: "dev-3",
                    serialNumber: "SN03",
                    userEmail: "op@isp",
                    host: "8.8.8.8",
                    params: pingParams,
                },
            },
            { genieAdapter: { createTask, setMultipleParameters }, createAuditLog },
        );

        expect(setMultipleParameters).toHaveBeenCalledWith("dev-3", pingParams);
        expect(createAuditLog).toHaveBeenCalledWith(
            expect.objectContaining({ action: "Ping Diagnostic", status: "Sucesso" }),
        );
    });

    it("registra falha na auditoria quando o adapter lança erro", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>().mockRejectedValue(new Error("ACS indisponível"));
        const setMultipleParameters = jest.fn<GenieNbiAdapter["setMultipleParameters"]>();
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        await expect(
            processCpeCwmpJob(
                {
                    id: "job-4",
                    data: { action: "reboot", deviceId: "dev-4", serialNumber: "SN04", userEmail: "op@isp" },
                },
                { genieAdapter: { createTask, setMultipleParameters }, createAuditLog },
            ),
        ).rejects.toThrow("ACS indisponível");

        expect(createAuditLog).toHaveBeenCalledWith(
            expect.objectContaining({ action: "Reboot Device", status: "Falha" }),
        );
    });
});
