import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.config";
import { AuthError } from "../utils/errorClasses";
import { SessionProvider } from "../../modules/auth/providers/session.provider";
import AccessLevel from "../../modules/auth/auth.model";
import type { AuthUser, AuthRequest } from "./types";

export type { AuthRequest, AuthUser };

const sessionProvider = new SessionProvider();

function extractBearerToken(req: AuthRequest): string | undefined {
    const authHeader = req.headers.authorization;
    if (!authHeader) return undefined;
    const [scheme, token] = authHeader.split(" ");
    if (scheme !== "Bearer" || !token) return undefined;
    return token;
}

export const authMiddleware = async (req: AuthRequest, _res: Response, next: NextFunction) => {
    const accessToken = req.cookies?.accessToken || extractBearerToken(req);

    if (!accessToken) {
        return next(new AuthError("Token não fornecido"));
    }

    try {
        const decoded = jwt.verify(accessToken, env.JWT_SECRET, { algorithms: ["HS256"] });

        if (typeof decoded === "string") {
            return next(new AuthError("Token inválido"));
        }

        const payload = decoded as unknown as AuthUser;

        // Revogação global: compara a tokenVersion do token com a corrente.
        // getTokenVersion consulta o Redis (rápido) e cai no MongoDB (fonte da
        // verdade) apenas em cache miss — sem hit no banco por request.
        const storedVersion = await sessionProvider.getTokenVersion(payload.sub);
        if (storedVersion === null || storedVersion !== payload.tokenVersion) {
            return next(new AuthError("Token inválido"));
        }

        // Tokens emitidos antes do RBAC não carregam `permissions`. Nesse caso
        // resolvemos o nível no Mongo apenas para esta request; tokens novos
        // (login/refresh) já trazem as permissões assinadas.
        let permissions = payload.permissions;
        if (!Array.isArray(permissions) && payload.roleId) {
            const accessLevel = await AccessLevel.findById(payload.roleId)
                .select("permissions")
                .lean();
            permissions = accessLevel?.permissions ?? [];
        }

        req.user = { ...payload, permissions: permissions ?? [] };
        next();
    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            return next(new AuthError("Token expirado"));
        }
        next(new AuthError("Token inválido"));
    }
};
