import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { CpeDeviceService } from "./cpe-device.service";
import { cpeCwmpQueue } from "./queues/cpe-cwmp.queue";
import { taskSchedulerQueue } from "../bulk-action/queues/scheduler.queue";
import AuditLog from "../audit/audit.model";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";

describe("CpeDeviceService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("enfileira reboot na fila CWMP e retorna jobId", async () => {
        const genieMock = {
            getDeviceSummary: jest
                .fn<GenieNbiAdapter["getDeviceSummary"]>()
                .mockResolvedValue({ _id: "dev-1", DeviceID: { SerialNumber: "SN-01" } }),
        };
        jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);
        const addSpy = jest.spyOn(cpeCwmpQueue, "add").mockResolvedValue({ id: "cwmp-job-1" } as never);

        const result = await CpeDeviceService.reboot("dev-1", "admin@isp");

        expect(addSpy).toHaveBeenCalledWith("reboot_dev-1", {
            action: "reboot",
            deviceId: "dev-1",
            serialNumber: "SN-01",
            userEmail: "admin@isp",
        });
        expect(result).toEqual({
            message: "Comando de reboot enfileirado para SN-01",
            jobId: "cwmp-job-1",
            status: "queued",
        });
    });

    it("enfileira sync na fila CWMP e retorna jobId", async () => {
        const genieMock = {
            getDeviceSummary: jest
                .fn<GenieNbiAdapter["getDeviceSummary"]>()
                .mockResolvedValue({ _id: "dev-2", DeviceID: { SerialNumber: "SN-02" } }),
        };
        jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);
        const addSpy = jest.spyOn(cpeCwmpQueue, "add").mockResolvedValue({ id: "cwmp-job-2" } as never);

        const result = await CpeDeviceService.sync("dev-2", "admin@isp");

        expect(addSpy).toHaveBeenCalledWith("sync_dev-2", {
            action: "sync",
            deviceId: "dev-2",
            serialNumber: "SN-02",
            userEmail: "admin@isp",
        });
        expect(result.jobId).toBe("cwmp-job-2");
        expect(result.status).toBe("queued");
    });

    it("agenda tarefa validando dispositivo no GenieNbiAdapter e gravando serial real", async () => {
        const genieMock = {
            getDeviceSummary: jest
                .fn<GenieNbiAdapter["getDeviceSummary"]>()
                .mockResolvedValue({ _id: "dev-3", DeviceID: { SerialNumber: "SN-03" } }),
        };
        jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);
        const addSpy = jest.spyOn(taskSchedulerQueue, "add").mockResolvedValue({ id: "sched-1" } as never);
        const auditSpy = jest.spyOn(AuditLog, "create").mockResolvedValue([] as never);

        const futureTime = new Date(Date.now() + 60_000).toISOString();
        const result = await CpeDeviceService.scheduleTask({
            deviceId: "dev-3",
            action: "refreshObject",
            time: futureTime,
            userEmail: "admin@isp",
        });

        expect(addSpy).toHaveBeenCalledWith(
            "scheduled_refreshObject_dev-3",
            { deviceId: "dev-3", action: "refreshObject", timestamp: futureTime },
            expect.objectContaining({ delay: expect.any(Number) }),
        );
        expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ serialNumber: "SN-03" }));
        expect(result.jobId).toBe("sched-1");
    });

    it("busca logs via GenieNbiAdapter e valida id ausente ou dispositivo inexistente", async () => {
        const genieMock = {
            getDeviceSummary: jest.fn<GenieNbiAdapter["getDeviceSummary"]>().mockResolvedValue(null),
            getDeviceLogs: jest
                .fn<GenieNbiAdapter["getDeviceLogs"]>()
                .mockResolvedValue([{ level: "ERROR", message: "Falha CWMP", timestamp: "2026-12-14T10:00:00.000Z" }]),
        };
        jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);

        await expect(CpeDeviceService.reboot("", "admin@isp")).rejects.toThrow(ValidationError);
        await expect(CpeDeviceService.reboot("missing", "admin@isp")).rejects.toThrow(NotFoundError);

        const logs = await CpeDeviceService.getLogs("dev-1");
        expect(logs).toHaveLength(1);
        expect(logs[0]?.level).toBe("ERROR");
    });
});
