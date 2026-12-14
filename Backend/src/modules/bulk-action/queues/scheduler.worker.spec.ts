import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { processScheduledTaskJob } from "./scheduler.processor";
import type { GenieNbiAdapter, GenieTaskResult } from "../../../integrations/genieacs/genie-nbi.adapter";

const okTaskResult: GenieTaskResult = {
    status: "success",
    detail: "Imediato",
    data: { _id: "task-1" },
};

describe("processScheduledTaskJob", () => {
    it("executa reboot e registra auditoria de sucesso", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>().mockResolvedValue(okTaskResult);
        const upgradeFirmware = jest.fn<GenieNbiAdapter["upgradeFirmware"]>();
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        const result = await processScheduledTaskJob(
            { id: "job-1", data: { deviceId: "dev-1", action: "reboot" } },
            { genieAdapter: { createTask, upgradeFirmware }, createAuditLog },
        );

        expect(createTask).toHaveBeenCalledWith("dev-1", { name: "reboot" });
        expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ status: "Sucesso", deviceId: "dev-1" }));
        expect(result).toEqual({ status: "success", action: "reboot", detail: "Imediato" });
    });

    it("executa sync e refreshObject com a mesma tarefa CWMP", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>().mockResolvedValue(okTaskResult);
        const upgradeFirmware = jest.fn<GenieNbiAdapter["upgradeFirmware"]>();
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        await processScheduledTaskJob(
            { id: "job-2", data: { deviceId: "dev-1", action: "sync" } },
            { genieAdapter: { createTask, upgradeFirmware }, createAuditLog },
        );
        await processScheduledTaskJob(
            { id: "job-3", data: { deviceId: "dev-1", action: "refreshObject", objectName: "Device.WiFi." } },
            { genieAdapter: { createTask, upgradeFirmware }, createAuditLog },
        );

        expect(createTask).toHaveBeenNthCalledWith(1, "dev-1", { name: "refreshObject", objectName: "" });
        expect(createTask).toHaveBeenNthCalledWith(2, "dev-1", {
            name: "refreshObject",
            objectName: "Device.WiFi.",
        });
    });

    it("executa factory_reset", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>().mockResolvedValue(okTaskResult);
        const upgradeFirmware = jest.fn<GenieNbiAdapter["upgradeFirmware"]>();
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        await processScheduledTaskJob(
            { id: "job-4", data: { deviceId: "dev-1", action: "factory_reset" } },
            { genieAdapter: { createTask, upgradeFirmware }, createAuditLog },
        );

        expect(createTask).toHaveBeenCalledWith("dev-1", { name: "factoryReset" });
    });

    it("valida parâmetros obrigatórios em firmware_update e chama upgradeFirmware quando completos", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>();
        const upgradeFirmware = jest.fn<GenieNbiAdapter["upgradeFirmware"]>().mockResolvedValue(okTaskResult);
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        await expect(
            processScheduledTaskJob(
                { id: "job-5", data: { deviceId: "dev-1", action: "firmware_update" } },
                { genieAdapter: { createTask, upgradeFirmware }, createAuditLog },
            ),
        ).rejects.toThrow("Parâmetros de firmware obrigatórios ausentes");

        await processScheduledTaskJob(
            {
                id: "job-6",
                data: {
                    deviceId: "dev-1",
                    action: "firmware_update",
                    fileUrl: "https://fw.isp/v2.bin",
                    fileName: "v2.bin",
                    fileSize: 2048,
                },
            },
            { genieAdapter: { createTask, upgradeFirmware }, createAuditLog },
        );

        expect(upgradeFirmware).toHaveBeenCalledWith("dev-1", "https://fw.isp/v2.bin", 2048, "v2.bin");
    });

    it("rejeita ação desconhecida e registra falha na auditoria", async () => {
        const createTask = jest.fn<GenieNbiAdapter["createTask"]>();
        const upgradeFirmware = jest.fn<GenieNbiAdapter["upgradeFirmware"]>();
        const createAuditLog = jest.fn<(entry: Record<string, unknown>) => Promise<unknown>>().mockResolvedValue(undefined);

        await expect(
            processScheduledTaskJob(
                { id: "job-7", data: { deviceId: "dev-1", action: "invalida" } },
                { genieAdapter: { createTask, upgradeFirmware }, createAuditLog },
            ),
        ).rejects.toThrow("Ação agendada desconhecida: invalida");

        expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({ status: "Falha", deviceId: "dev-1" }));
    });
});
