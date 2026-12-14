import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Request, Response } from "express";
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { CpeRepository } from "./cpe.repository";
import { LocationService } from "./location.service";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";
import type { ICpeModel } from "./models/cpe.model";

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

describe("LocationService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("retorna localização real do banco no envelope padrão", async () => {
        const genieMock = {
            getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([
                {
                    _id: "dev-loc-1",
                    DeviceID: { SerialNumber: "SN-LOC-1" },
                    "Device.IP.Interface.1.IPv4Address.1.IPAddress": { _value: "198.51.100.7" },
                },
            ]),
        };
        const repoMock = {
            findOne: jest.fn<CpeRepository["findOne"]>().mockResolvedValue({
                serialNumber: "SN-LOC-1",
                latitude: -23.5505,
                longitude: -46.6333,
                address: "Av Paulista, 1000",
                city: "Sao Paulo",
                state: "SP",
            } as unknown as ICpeModel),
        };

        jest.spyOn(container, "resolve").mockImplementation((token: unknown) => {
            if (token === GenieNbiAdapter) return genieMock as unknown as GenieNbiAdapter;
            if (token === CpeRepository) return repoMock as unknown as CpeRepository;
            throw new Error("Unexpected token");
        });

        const { res, status, json } = mockResponse();
        await LocationService.getDeviceLocation(mockRequest({ params: { id: "dev-loc-1" } }), res);

        expect(status).toHaveBeenCalledWith(200);
        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                data: expect.objectContaining({
                    serialNumber: "SN-LOC-1",
                    latitude: -23.5505,
                    longitude: -46.6333,
                    ipAddress: "198.51.100.7",
                    source: "database",
                }),
            }),
        );
    });

    it("lança NotFoundError quando não existe coordenada cadastrada", async () => {
        const genieMock = {
            getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([
                { _id: "dev-loc-2", DeviceID: { SerialNumber: "SN-LOC-2" } },
            ]),
        };
        const repoMock = {
            findOne: jest.fn<CpeRepository["findOne"]>().mockResolvedValue(null),
        };

        jest.spyOn(container, "resolve").mockImplementation((token: unknown) => {
            if (token === GenieNbiAdapter) return genieMock as unknown as GenieNbiAdapter;
            if (token === CpeRepository) return repoMock as unknown as CpeRepository;
            throw new Error("Unexpected token");
        });

        const { res } = mockResponse();
        await expect(LocationService.getDeviceLocation(mockRequest({ params: { id: "dev-loc-2" } }), res)).rejects.toThrow(
            NotFoundError,
        );
    });

    it("lança ValidationError quando id não é informado", async () => {
        const { res } = mockResponse();
        await expect(LocationService.getDeviceLocation(mockRequest({ params: {} }), res)).rejects.toThrow(
            ValidationError,
        );
    });
});
