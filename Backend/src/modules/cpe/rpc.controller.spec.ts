import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Request, Response } from "express";
import { container } from "../../core/di/container";
import { RpcController } from "./rpc.controller";
import { RpcService } from "./services/rpc.service";
import { ForbiddenError, ValidationError } from "../../core/utils/errorClasses";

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

describe("RpcController", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("responde no envelope padrão ao executar RPC no novo formato", async () => {
        const rpcMock = {
            executeRpc: jest.fn<RpcService["executeRpc"]>().mockResolvedValue({
                rpc: "reboot",
                result: { status: "success", detail: "Imediato" },
                message: "RPC reboot executado com sucesso",
            }),
        };
        jest.spyOn(container, "resolve").mockReturnValue(rpcMock as unknown as RpcService);

        const { res, status, json } = mockResponse();
        await RpcController.execute(
            mockRequest({ body: { deviceId: "dev-1", rpc: "reboot", params: {} } }),
            res,
        );

        expect(status).toHaveBeenCalledWith(200);
        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                data: expect.objectContaining({ rpc: "reboot" }),
            }),
        );
    });

    it("propaga erros de domínio e lança ValidationError para payload inválido", async () => {
        const rpcMock = {
            executeRpc: jest.fn<RpcService["executeRpc"]>().mockRejectedValue(new ForbiddenError("Bloqueado")),
        };
        jest.spyOn(container, "resolve").mockReturnValue(rpcMock as unknown as RpcService);

        const { res } = mockResponse();

        await expect(
            RpcController.execute(mockRequest({ body: { deviceId: "dev-1", rpc: "setParameterValues" } }), res),
        ).rejects.toThrow(ForbiddenError);

        await expect(RpcController.execute(mockRequest({ body: {} }), res)).rejects.toThrow(ValidationError);
        await expect(RpcController.getWritableParameters(mockRequest({ params: {} }), res)).rejects.toThrow(
            ValidationError,
        );
    });
});
