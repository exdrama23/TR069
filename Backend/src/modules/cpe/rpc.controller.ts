import type { Request, Response } from "express";
import { z } from "zod";
import { container } from "../../core/di/container";
import { qs } from "../../core/utils/query";
import type { AuthRequest } from "../../core/middleware/types";
import { RpcService } from "./services/rpc.service";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { AppError, ForbiddenError, NotFoundError, ValidationError } from "../../core/utils/errorClasses";

export class RpcController {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    static async execute(req: Request, res: Response): Promise<void> {
        const rpcService = container.resolve(RpcService);

        const newFormatSchema = z.object({
            deviceId: z.string().min(1),
            rpc: z.string().min(1),
            params: z.any().optional(),
        });

        const oldFormatSchema = z.object({
            deviceId: z.string().min(1),
            parameter: z.string().min(1),
            value: z.any().optional(),
        });

        const newParsed = newFormatSchema.safeParse(req.body);
        const oldParsed = oldFormatSchema.safeParse(req.body);

        const userEmail =
            (req as AuthRequest).user?.email ||
            (req as unknown as { user?: { email?: string } }).user?.email ||
            "unknown";

        if (newParsed.success && newParsed.data.rpc) {
            const { deviceId, rpc, params } = newParsed.data;
            try {
                const result = await rpcService.executeRpc(deviceId, rpc, params, userEmail);
                res.json(result);
                return;
            } catch (error: unknown) {
                const err = error as AppError & { details?: unknown };
                if (error instanceof ForbiddenError) {
                    res.status(403).json({ error: err.message });
                    return;
                }
                if (error instanceof ValidationError) {
                    const isUnsupported =
                        err.message.includes("não suportado") || err.message.includes("não implementado");
                    res.status(400).json({
                        error: err.message,
                        ...(isUnsupported ? { allowed: RpcService.ALLOWED_RPCS } : {}),
                        details: err.details ?? err.message,
                    });
                    return;
                }
                if (error instanceof AppError) {
                    res.status(err.statusCode).json({ error: err.message, details: err.details ?? err.message });
                    return;
                }
                const msg = error instanceof Error ? error.message : String(error);
                res.status(500).json({ error: `Falha ao executar ${rpc}`, details: msg });
                return;
            }
        }

        if (oldParsed.success) {
            const { deviceId, parameter, value = "" } = oldParsed.data;
            try {
                const result = await rpcService.setParameter(deviceId, parameter, value, userEmail);
                res.json(result);
                return;
            } catch (error: unknown) {
                const err = error as AppError;
                if (error instanceof ForbiddenError) {
                    res.status(403).json({ error: err.message });
                    return;
                }
                if (error instanceof ValidationError) {
                    res.status(400).json({ error: err.message, details: err.details ?? err.message });
                    return;
                }
                if (error instanceof AppError) {
                    res.status(err.statusCode).json({
                        error: err.message,
                        details: (err as AppError).details ?? err.message,
                    });
                    return;
                }
                const msg = error instanceof Error ? error.message : String(error);
                res.status(500).json({
                    error: "Falha ao executar setParameterValues",
                    details: msg,
                });
                return;
            }
        }

        res.status(400).json({
            error: "Formato inválido. Use { deviceId, rpc, params? } ou { deviceId, parameter, value? }",
            details: {
                newFormat: newParsed.error?.issues,
                oldFormat: oldParsed.error?.issues,
            },
        });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getWritableParameters(req: Request, res: Response): Promise<void> {
        const rpcService = container.resolve(RpcService);
        const id = qs(req.params.id);
        if (!id) {
            res.status(400).json({ error: "Device ID is required" });
            return;
        }

        try {
            const data = await rpcService.getWritableParameters(id);
            res.json(data);
            return;
        } catch (error: unknown) {
            const err = error as AppError;
            if (error instanceof NotFoundError) {
                res.status(404).json({ error: err.message });
                return;
            }
            if (error instanceof ValidationError) {
                res.status(400).json({ error: err.message, details: err.details });
                return;
            }
            if (error instanceof AppError) {
                res.status(err.statusCode).json({ error: err.message, details: err.details });
                return;
            }
            const msg = error instanceof Error ? error.message : String(error);
            res.status(500).json({ error: "Erro ao buscar parâmetros", details: msg });
        }
    }
}

export default RpcController;
