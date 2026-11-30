import type { Request, Response } from "express";

export interface AuthUser {
    sub: string;
    email: string;
    emailHash: string;
    tokenVersion: number;
    role: string;
    roleId: string;
    permissions: string[];
    sessionId: string;
}

export interface AuthRequest extends Request {
    user?: AuthUser;
}

export type AsyncHandler = (req: Request, res: Response) => Promise<void>;

export type Controller = Record<string, AsyncHandler>;

export function asController<T extends object>(ctrl: T): Controller {
    // Controllers estáticos carregam props de construtor (prototype/name);
    // o roteador usa só handlers string → cast contido aqui.
    return ctrl as unknown as Controller;
}
