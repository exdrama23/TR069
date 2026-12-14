import { Router, Response, NextFunction, RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import { getRouteConfig, RouteConfig, RateLimitConfig } from "./routeConfig";
import { asyncHandler } from "./asyncHandler";
import { authMiddleware } from "./auth";
import { csrfMiddleware } from "./csrf";
import { validate } from "./validate";
import { AppError } from "../utils/errorClasses";
import { AuthRequest, Controller } from "./types";
import { hasEveryPermission } from "./permissions";
function buildRateLimiter(config: RateLimitConfig): RequestHandler {
    return rateLimit({
        windowMs: config.windowMs,
        max: config.max,
        standardHeaders: true,
        legacyHeaders: false,
        message: config.message ? { error: config.message } : undefined,
    });
}

export function requirePermissions(...required: string[]): RequestHandler {
    return (req: AuthRequest, _res: Response, next: NextFunction) => {
        if (!req.user) {
            return next(new AppError("Não autenticado", 401, "AUTH_ERROR"));
        }
        if (!hasEveryPermission(req.user.permissions, required)) {
            return next(new AppError("Acesso negado", 403, "FORBIDDEN"));
        }
        next();
    };
}

function enforceRoles(allowedRoles: string[]): RequestHandler {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            return next(new AppError("Não autenticado", 401, "AUTH_ERROR"));
        }
        if (!req.user.role || !allowedRoles.includes(req.user.role)) {
            return next(new AppError("Acesso negado", 403, "FORBIDDEN"));
        }
        next();
    };
}

type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

export function applyRoute(
    router: Router,
    method: HttpMethod,
    path: string,
    controller: Controller,
    handlerName: string,
): void {
    const config: RouteConfig = getRouteConfig(controller, handlerName) || {};
    const middlewares: RequestHandler[] = [];

    if (config.auth !== false) {
        middlewares.push(authMiddleware as RequestHandler);
        middlewares.push(csrfMiddleware as RequestHandler);
    }

    if (config.roles && config.roles.length > 0) {
        middlewares.push(enforceRoles(config.roles));
    }

    if (config.permissions && config.permissions.length > 0) {
        middlewares.push(requirePermissions(...config.permissions));
    }

    const validations = [
        ...(config.validations ?? []),
        ...(config.validation ? [config.validation] : []),
    ];

    for (const validationConfig of validations) {
        middlewares.push(validate(validationConfig.schema, validationConfig.source || "body"));
    }

    if (config.rateLimit) {
        middlewares.push(buildRateLimiter(config.rateLimit));
    }

    const handler = controller[handlerName]!;
    middlewares.push(asyncHandler(handler.bind(controller)));

    router[method](path, ...middlewares);
}
