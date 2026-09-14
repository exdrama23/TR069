import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

/**
 * Base Socket.io hook.
 *
 * - Connects on mount, disconnects on unmount.
 * - Reconnects automatically with exponential back-off (built into socket.io-client).
 * - Auth is cookie-based: the browser sends the httpOnly accessToken cookie
 *   automatically via `withCredentials: true`. No token from localStorage needed.
 *
 * Returns the live Socket instance so consumers can attach their own listeners.
 * The instance is stored in state (not a ref) because consumers read it during
 * render; it is null until the connection is established, then set via the
 * 'connect' event callback (avoiding synchronous setState within the effect).
 */
export function useSocket(): Socket | null {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    // VITE_API_URL="/api" (produção via proxy nginx, same-origin) → usa a
    // origem atual. URL absoluta → deriva o host da API.
    // Ausente → padrão de desenvolvimento (http://localhost:3005).
    const rawApiUrl: string | undefined = import.meta.env.VITE_API_URL;
    const socketUrl = rawApiUrl?.startsWith('/')
      ? window.location.origin
      : rawApiUrl?.replace(/\/api\/?$/, '') || 'http://localhost:3005';
    const instance = io(
      socketUrl,
      {
        withCredentials: true,
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 30000,
        reconnectionAttempts: Infinity,
      },
    );

    const handleConnect = () => {
      setSocket(instance);
    };

    instance.on('connect', handleConnect);
    instance.on('disconnect', (reason) => {
      console.debug('[socket] disconnected', reason);
    });

    instance.on('connect_error', (err) => {
      console.warn('[socket] connection error', err.message);
    });

    return () => {
      instance.off('connect', handleConnect);
      instance.disconnect();
      setSocket(null);
    };
  }, []);

  return socket;
}
