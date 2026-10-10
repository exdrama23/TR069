import type { NextFunction, Request, Response } from "express";
import { apiRequestsTotal, apiRequestDuration } from "./metrics.definitions";

const SKIPPED_PATHS = new Set(["/metrics", "/health"]);

/**
 * Mede cada requisição (contador + duração). Registrado ANTES das rotas,
 * mas lê `req.route` no evento `finish` — quando o roteamento já resolveu
 * o template (ex.: `/api/cpes/:id`), evitando cardinalidade alta por ID.
 */
export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
    if (SKIPPED_PATHS.has(req.path)) {
        next();
        return;
    }

    const start = process.hrtime.bigint();

    res.on("finish", () => {
        const route = req.route && typeof req.route.path === "string" ? `${req.baseUrl}${req.route.path}` : "unmatched";
        const method = req.method;
        const status = String(res.statusCode);
        const durationSeconds = Number(process.hrtime.bigint() - start) / 1e9;

        try {
            apiRequestsTotal.inc({ method, route, status });
            apiRequestDuration.observe({ method, route }, durationSeconds);
        } catch {
            // Métrica nunca pode quebrar a requisição.
        }
    });

    next();
}
