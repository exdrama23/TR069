import { Response } from "express";

interface ApiResponse<T = unknown> {
    success: boolean;
    data: T;
    message: string;
    error?: unknown;
}

interface PaginatedMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
    meta: PaginatedMeta;
}

export function success<T>(res: Response, data: T, message = "Operação realizada com sucesso", statusCode = 200) {
    const body: ApiResponse<T> = { success: true, data, message };
    return res.status(statusCode).json(body);
}

export function created<T>(res: Response, data: T, message = "Recurso criado com sucesso") {
    return success(res, data, message, 201);
}

export function noContent(res: Response) {
    return res.status(204).send();
}

export function paginated<T>(
    res: Response,
    data: T[],
    total: number,
    page: number,
    limit: number,
    message = "Lista recuperada com sucesso",
) {
    const body: PaginatedResponse<T> = {
        success: true,
        data,
        message,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
    return res.status(200).json(body);
}

export function error(res: Response, message: string, statusCode = 500, code?: string, details?: unknown) {
    const body: ApiResponse<null> = {
        success: false,
        data: null,
        message,
        error: { code: code || "INTERNAL_ERROR", details },
    };
    return res.status(statusCode).json(body);
}
