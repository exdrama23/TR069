import { ZodError } from "zod";

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly details?: unknown;

    constructor(message: string, statusCode = 500, code = "INTERNAL_ERROR", details?: unknown) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

export class NotFoundError extends AppError {
    constructor(entity = "Recurso") {
        super(`${entity} não encontrado(a)`, 404, "NOT_FOUND");
        this.name = "NotFoundError";
    }
}

export class ValidationError extends AppError {
    constructor(message = "Dados inválidos", details?: unknown) {
        super(message, 400, "VALIDATION_ERROR", details);
        this.name = "ValidationError";
    }

    static fromZod(error: ZodError) {
        return new ValidationError("Erro de validação", error.issues);
    }
}

export class AuthError extends AppError {
    constructor(message = "Não autorizado") {
        super(message, 401, "AUTH_ERROR");
        this.name = "AuthError";
    }
}

export class ForbiddenError extends AppError {
    constructor(message = "Acesso negado") {
        super(message, 403, "FORBIDDEN");
        this.name = "ForbiddenError";
    }
}

export class GenieAcsError extends AppError {
    public readonly deviceId: string | undefined;

    constructor(message: string, deviceId?: string, statusCode = 502) {
        super(`GenieACS: ${message}`, statusCode, "GENIE_ACS_ERROR");
        this.name = "GenieAcsError";
        this.deviceId = deviceId;
    }
}

export class DeviceOfflineError extends AppError {
    public readonly deviceId: string;

    constructor(deviceId: string) {
        super(`Dispositivo ${deviceId} está offline ou inacessível`, 503, "DEVICE_OFFLINE");
        this.name = "DeviceOfflineError";
        this.deviceId = deviceId;
    }
}

export class DatabaseError extends AppError {
    constructor(message = "Erro no banco de dados") {
        super(message, 422, "DATABASE_ERROR");
        this.name = "DatabaseError";
    }
}

export class RateLimitError extends AppError {
    constructor(_retryAfterMs = 60000) {
        super("Muitas requisições. Tente novamente mais tarde.", 429, "RATE_LIMIT");
        this.name = "RateLimitError";
    }
}
