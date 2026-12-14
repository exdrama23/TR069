import type { Request, Response } from "express";
import { z } from "zod";
import { container } from "../../core/di/container";
import { qs } from "../../core/utils/query";
import { success } from "../../core/utils/response";
import type { AuthRequest } from "../../core/middleware/types";
import { RpcService } from "./services/rpc.service";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { ValidationError } from "../../core/utils/errorClasses";

const rpcNewFormatSchema = z.object({
    deviceId: z.string().min(1),
    rpc: z.string().min(1),
    params: z.unknown().optional(),
});

const rpcOldFormatSchema = z.object({
    deviceId: z.string().min(1),
    parameter: z.string().min(1),
    value: z.unknown().optional(),
});

export class RpcController {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    static async execute(req: Request, res: Response) {
        const rpcService = container.resolve(RpcService);
        const newParsed = rpcNewFormatSchema.safeParse(req.body);
        const oldParsed = rpcOldFormatSchema.safeParse(req.body);

        const userEmail = (req as AuthRequest).user?.email || "unknown";

        if (newParsed.success && newParsed.data.rpc) {
            const { deviceId, rpc, params } = newParsed.data;
            const result = await rpcService.executeRpc(deviceId, rpc, params, userEmail);
            return success(res, result);
        }

        if (oldParsed.success) {
            const { deviceId, parameter, value = "" } = oldParsed.data;
            const result = await rpcService.setParameter(deviceId, parameter, value, userEmail);
            return success(res, result);
        }

        throw new ValidationError(
            "Formato inválido. Use { deviceId, rpc, params? } ou { deviceId, parameter, value? }",
            {
                newFormat: newParsed.error?.issues,
                oldFormat: oldParsed.error?.issues,
            },
        );
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getWritableParameters(req: Request, res: Response) {
        const rpcService = container.resolve(RpcService);
        const id = qs(req.params.id);
        if (!id) {
            throw new ValidationError("ID do dispositivo é obrigatório");
        }

        const data = await rpcService.getWritableParameters(id);
        return success(res, data);
    }
}

export default RpcController;
