import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Request, Response } from "express";
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { DiagnosticService } from "../../modules/cpe/diagnostic.service";
import { cpeCwmpQueue } from "../../modules/cpe/queues/cpe-cwmp.queue";
import { AppError, ValidationError } from "../../core/utils/errorClasses";
import type { GenieAcsDevice } from "../../modules/cpe/types/genie-acs-device.type";

function mockRequest(overrides?: Partial<Request>): Request {
    return { params: {}, query: {}, body: {}, ...overrides } as Request;
}

function mockResponse() {
    const status = jest.fn();
    const json = jest.fn();
    const res = { status, json } as unknown as Response;
    status.mockReturnValue(res);
    json.mockReturnValue(res);
    return { res, status, json };
}

describe("DiagnosticService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    describe("runPing", () => {
        it("enfileira ping em dispositivo TR-098 e responde 202 no envelope padrão", async () => {
            const mockDevice = {
                _id: "id-123",
                DeviceID: { SerialNumber: "GPON123" },
                InternetGatewayDevice: {
                    IPPingDiagnostics: { DiagnosticsState: { _value: "None" } },
                },
            } as unknown as GenieAcsDevice;

            const genieMock = {
                getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([mockDevice]),
            };
            jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);
            const addSpy = jest.spyOn(cpeCwmpQueue, "add").mockResolvedValue({ id: "ping-job-1" } as never);

            const req = mockRequest({ params: { id: "id-123" }, body: { host: "8.8.8.8" } });
            const { res, status, json } = mockResponse();

            await DiagnosticService.runPing(req, res);

            expect(addSpy).toHaveBeenCalledWith(
                "ping_id-123",
                expect.objectContaining({
                    action: "ping",
                    deviceId: "id-123",
                    host: "8.8.8.8",
                    params: expect.arrayContaining([
                        expect.arrayContaining(["InternetGatewayDevice.IPPingDiagnostics.Host", "8.8.8.8"]),
                    ]),
                }),
            );
            expect(status).toHaveBeenCalledWith(202);
            expect(json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.objectContaining({ jobId: "ping-job-1", state: "Queued" }),
                }),
            );
        });

        it("enfileira ping em dispositivo TR-181", async () => {
            const mockDevice = {
                _id: "id-456",
                DeviceID: { SerialNumber: "TR181SN" },
                Device: {
                    IP: {
                        Diagnostics: {
                            IPPing: { DiagnosticsState: { _value: "None" } },
                        },
                    },
                },
            } as unknown as GenieAcsDevice;

            const genieMock = {
                getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([mockDevice]),
            };
            jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);
            const addSpy = jest.spyOn(cpeCwmpQueue, "add").mockResolvedValue({ id: "ping-job-2" } as never);

            const req = mockRequest({ params: { id: "id-456" }, body: { host: "google.com", count: 5 } });
            const { res, status } = mockResponse();

            await DiagnosticService.runPing(req, res);

            expect(addSpy).toHaveBeenCalledWith(
                "ping_id-456",
                expect.objectContaining({
                    params: expect.arrayContaining([
                        expect.arrayContaining(["Device.IP.Diagnostics.IPPing.Host", "google.com"]),
                    ]),
                }),
            );
            expect(status).toHaveBeenCalledWith(202);
        });

        it("lança AppError 409 se já houver ping em andamento", async () => {
            const mockDevice = {
                _id: "id-123",
                InternetGatewayDevice: {
                    IPPingDiagnostics: { DiagnosticsState: { _value: "Running" } },
                },
            } as unknown as GenieAcsDevice;

            const genieMock = {
                getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([mockDevice]),
            };
            jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);

            const req = mockRequest({ params: { id: "id-123" }, body: { host: "8.8.8.8" } });
            const { res } = mockResponse();

            await expect(DiagnosticService.runPing(req, res)).rejects.toMatchObject({
                statusCode: 409,
                code: "CONFLICT",
            });
            await expect(DiagnosticService.runPing(req, res)).rejects.toThrow(AppError);
        });
    });

    describe("runTraceroute", () => {
        it("enfileira traceroute em dispositivo TR-098 e responde 202", async () => {
            const mockDevice = {
                _id: "id-123",
                InternetGatewayDevice: {
                    TraceRouteDiagnostics: { DiagnosticsState: { _value: "None" } },
                },
            } as unknown as GenieAcsDevice;

            const genieMock = {
                getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([mockDevice]),
            };
            jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);
            const addSpy = jest.spyOn(cpeCwmpQueue, "add").mockResolvedValue({ id: "trace-job-1" } as never);

            const req = mockRequest({ params: { id: "id-123" }, body: { host: "8.8.8.8" } });
            const { res, status, json } = mockResponse();

            await DiagnosticService.runTraceroute(req, res);

            expect(addSpy).toHaveBeenCalledWith(
                "traceroute_id-123",
                expect.objectContaining({ action: "traceroute", host: "8.8.8.8" }),
            );
            expect(status).toHaveBeenCalledWith(202);
            expect(json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.objectContaining({ jobId: "trace-job-1", state: "Queued" }),
                }),
            );
        });
    });

    describe("getResults", () => {
        it("retorna resultados de ping no envelope padrão", async () => {
            const mockDevice = {
                _id: "id-123",
                InternetGatewayDevice: {
                    IPPingDiagnostics: { DiagnosticsState: { _value: "Complete" } },
                },
            } as unknown as GenieAcsDevice;

            const genieMock = {
                getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([mockDevice]),
                getDiagnosticResults: jest.fn<GenieNbiAdapter["getDiagnosticResults"]>().mockResolvedValue({
                    InternetGatewayDevice: {
                        IPPingDiagnostics: {
                            DiagnosticsState: { _value: "Complete" },
                            SuccessCount: { _value: 4 },
                        },
                    },
                }),
            };
            jest.spyOn(container, "resolve").mockReturnValue(genieMock as unknown as GenieNbiAdapter);

            const req = mockRequest({ params: { id: "id-123", type: "ping" } });
            const { res, status, json } = mockResponse();

            await DiagnosticService.getResults(req, res);

            expect(status).toHaveBeenCalledWith(200);
            expect(json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.objectContaining({
                        DiagnosticsState: { _value: "Complete" },
                    }),
                }),
            );
        });

        it("lança ValidationError para tipo inválido", async () => {
            const req = mockRequest({ params: { id: "id-123", type: "invalid" } });
            const { res } = mockResponse();

            await expect(DiagnosticService.getResults(req, res)).rejects.toThrow(ValidationError);
        });
    });
});
