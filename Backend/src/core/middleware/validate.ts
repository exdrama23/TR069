import { Request, Response, NextFunction } from "express";
import { ZodTypeAny, ZodError } from "zod";
import { ValidationError } from "../utils/errorClasses";
import { error as sendError } from "../utils/response";

type ValidationTarget = "body" | "query" | "params";

export function validate(schema: ZodTypeAny, source: ValidationTarget = "body") {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            const parsed = schema.parse(req[source]);
            if (source === "query") {
                Object.defineProperty(req, "query", {
                    value: parsed,
                    writable: true,
                    enumerable: true,
                    configurable: true,
                });
            } else {
                Object.assign(req, { [source]: parsed });
            }
            next();
        } catch (err) {
            if (err instanceof ZodError) {
                const validationError = ValidationError.fromZod(err);
                return sendError(res, validationError.message, 400, "VALIDATION_ERROR", err.issues);
            }
            next(err);
        }
    };
}

export function validatePaginatedQuery(schema: ZodTypeAny) {
    return validate(schema, "query");
}

export function validateParams(schema: ZodTypeAny) {
    return validate(schema, "params");
}
