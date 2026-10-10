import http from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.config";
import logger from "../logger/logger";

let io: SocketIOServer | null = null;

export function getIO(): SocketIOServer {
    if (!io) throw new Error("Socket.io server not initialized. Call createSocketServer first.");
    return io;
}

/**
 * Extract the access token from socket handshake.
 * Tries (in order):
 *   1. auth.token  (explicit JS-side token)
 *   2. query.token (URL query param, e.g. from SSE fallback)
 *   3. Cookie header parsed from the HTTP upgrade request
 */
function extractToken(socket: Socket): string | undefined {
    const explicit =
        (socket.handshake.auth?.token as string | undefined) || (socket.handshake.query?.token as string | undefined);
    if (explicit) return explicit;

    const cookieHeader = socket.handshake.headers?.cookie;
    if (cookieHeader) {
        const cookies = Object.fromEntries(
            cookieHeader.split(";").map(c => {
                const [key, ...rest] = c.trim().split("=");
                return [key!, rest.join("=")];
            }),
        );
        return cookies.accessToken;
    }

    return undefined;
}

/**
 * Verify JWT from socket handshake auth, query string, or httpOnly cookie.
 * Populates `socket.data.user` with the decoded token on success.
 * Rejects the connection on failure.
 */
function authenticateSocket(socket: Socket): boolean {
    const token = extractToken(socket);

    if (!token) {
        logger.warn({ socketId: socket.id }, "Socket connection rejected: no token provided");
        socket.disconnect(true);
        return false;
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });

        if (typeof decoded === "string") {
            logger.warn({ socketId: socket.id }, "Socket connection rejected: invalid token");
            socket.disconnect(true);
            return false;
        }

        socket.data.user = decoded;
        return true;
    } catch (err) {
        const reason = err instanceof jwt.TokenExpiredError ? "token expired" : "invalid token";
        logger.warn({ socketId: socket.id, reason }, "Socket connection rejected");
        socket.disconnect(true);
        return false;
    }
}

export function createSocketServer(server: http.Server): SocketIOServer {
    io = new SocketIOServer(server, {
        cors: {
            origin: env.CORS_ORIGIN.split(",")
                .map(origin => origin.trim())
                .filter(Boolean),
            methods: ["GET", "POST"],
            credentials: true,
        },
        pingInterval: 25000,
        pingTimeout: 20000,
    });

    io.on("connection", socket => {
        if (!authenticateSocket(socket)) return;

        logger.info({ socketId: socket.id, userId: socket.data.user?.sub }, "Socket client authenticated");

        socket.on("join:device", (deviceId: string) => {
            socket.join(`device:${deviceId}`);
        });

        socket.on("leave:device", (deviceId: string) => {
            socket.leave(`device:${deviceId}`);
        });

        socket.on("disconnect", reason => {
            logger.debug({ socketId: socket.id, reason }, "Socket disconnected");
        });
    });

    return io;
}

export function emitDeviceEvent(deviceId: string, event: string, data: unknown): void {
    if (!io) return;
    io.to(`device:${deviceId}`).emit(event, data);
}
