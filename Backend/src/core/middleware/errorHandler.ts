import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError, ValidationError, DatabaseError, AuthError } from "../utils/errorClasses";
import { error as sendError } from "../utils/response";
import logger from "../logger/logger";

interface HttpError extends Error {
    status?: number;
    code?: string;
}

export const errorHandler = (err: HttpError, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
        logger.warn({ err: err.message, code: err.code, path: req.path, details: err.details }, "AppError");
        return sendError(res, err.message, err.statusCode, err.code, err.details);
    }

    if (err instanceof ZodError) {
        const validationError = ValidationError.fromZod(err);
        logger.warn({ issues: err.issues, path: req.path }, "Validation Error");
        return sendError(res, validationError.message, 400, "VALIDATION_ERROR", err.issues);
    }

    if (err.name === "MongooseError" || err.name === "ValidationError") {
        const dbError = new DatabaseError(err.message);
        logger.error({ err: err.message, path: req.path }, "Database Error");
        return sendError(res, dbError.message, 422, "DATABASE_ERROR");
    }

    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        const authError = new AuthError("Token inválido ou expirado");
        return sendError(res, authError.message, 401, "AUTH_ERROR");
    }

    if (err.status === 429 || err.code === "RATE_LIMIT") {
        return sendError(res, "Muitas requisições. Tente novamente.", 429, "RATE_LIMIT");
    }

    logger.error({ err: err.message, stack: err.stack, path: req.path }, "Unhandled Error");
    return sendError(res, "Erro interno no servidor", 500, "INTERNAL_ERROR");
};
