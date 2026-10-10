import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errorClasses";
import { compareHashes, createHmacSHA256Hash } from "../utils/crypto.utils";
import { XSRF_TOKEN_COOKIE } from "../utils/cookie.util";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const XSRF_HEADER = "x-xsrf-token";

/**
 * Proteção CSRF (double-submit: cookie + header custom).
 *
 * Aplica-se apenas a requisições autenticadas via cookie (vetor de autoridade
 * ambiente — o cenário vulnerável a CSRF). Requisições autenticadas via Bearer
 * token não dependem de cookie e não são vulneráveis — passam sem checagem.
 *
 * O frontend (axios com withCredentials) lê o cookie XSRF-TOKEN e o ecoa no
 * header X-XSRF-TOKEN automaticamente. A comparação é feita sobre HMAC-SHA256
 * com timing-safe equal, evitando vazamento por tempo.
 */
export const csrfMiddleware = (req: Request, _res: Response, next: NextFunction) => {
    if (SAFE_METHODS.has(req.method)) return next();
    if (!req.cookies?.accessToken) return next();

    const headerToken = req.headers[XSRF_HEADER];
    const cookieToken = req.cookies[XSRF_TOKEN_COOKIE];

    if (typeof headerToken !== "string" || typeof cookieToken !== "string" || !headerToken || !cookieToken) {
        return next(new AppError("Falha na verificação CSRF", 403, "CSRF_ERROR"));
    }

    if (!compareHashes(createHmacSHA256Hash(headerToken), createHmacSHA256Hash(cookieToken))) {
        return next(new AppError("Falha na verificação CSRF", 403, "CSRF_ERROR"));
    }

    next();
};
