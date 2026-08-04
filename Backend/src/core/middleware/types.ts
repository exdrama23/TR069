import type { Request, Response } from 'express';

export interface AuthUser {
  sub: string;
  email: string;
  emailHash: string;
  tokenVersion: number;
  role: string;
  roleId: string;
  sessionId: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export type AsyncHandler = (req: Request, res: Response) => Promise<void>;

export type Controller = Record<string, AsyncHandler>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function asController(ctrl: any): Controller {
  return ctrl;
}
