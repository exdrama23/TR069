import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';

let io: SocketIOServer | null = null;

export function getIO(): SocketIOServer {
  if (!io) throw new Error('Socket.io server not initialized. Call createSocketServer first.');
  return io;
}

export function createSocketServer(server: http.Server): SocketIOServer {
  io = new SocketIOServer(server, {
    cors: {
      origin: env.CORS_ORIGIN?.split(',') || 'http://localhost:5173',
      methods: ['GET', 'POST'],
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  io.on('connection', (socket) => {
    socket.on('join:device', (deviceId: string) => {
      socket.join(`device:${deviceId}`);
    });

    socket.on('leave:device', (deviceId: string) => {
      socket.leave(`device:${deviceId}`);
    });
  });

  return io;
}

export function emitDeviceEvent(deviceId: string, event: string, data: unknown): void {
  if (!io) return;
  io.to(`device:${deviceId}`).emit(event, data);
}
