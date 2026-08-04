import { useEffect, useCallback, useRef } from 'react';
import { useSocket } from './useSocket';

/**
 * Device-scoped Socket.io hook.
 *
 * - Joins the device room on mount, leaves on unmount.
 * - Provides typed `on` / `off` helpers that auto-clean on unmount.
 * - Falls back gracefully when the socket is unavailable (returns no-op functions).
 */
export function useDeviceSocket(deviceId: string | undefined) {
  const socket = useSocket();
  const listenersRef = useRef<Map<string, Set<(...args: unknown[]) => void>>>(new Map());

  // Join / leave room
  useEffect(() => {
    if (!socket || !deviceId) return;

    socket.emit('join:device', deviceId);

    return () => {
      socket.emit('leave:device', deviceId);
    };
  }, [socket, deviceId]);

  /**
   * Register a listener for a specific event on this device room.
   * The listener is automatically removed on unmount.
   */
  const on = useCallback(
    (event: string, callback: (...args: unknown[]) => void) => {
      if (!socket) return;

      socket.on(event, callback);

      // Track for cleanup
      if (!listenersRef.current.has(event)) {
        listenersRef.current.set(event, new Set());
      }
      listenersRef.current.get(event)!.add(callback);
    },
    [socket],
  );

  /**
   * Manually remove a previously registered listener.
   */
  const off = useCallback(
    (event: string, callback: (...args: unknown[]) => void) => {
      if (!socket) return;

      socket.off(event, callback);
      listenersRef.current.get(event)?.delete(callback);
    },
    [socket],
  );

  // Cleanup all tracked listeners on unmount
  useEffect(() => {
    return () => {
      if (!socket) return;
      listenersRef.current.forEach((callbacks, event) => {
        callbacks.forEach((cb) => socket.off(event, cb));
      });
      listenersRef.current.clear();
    };
  }, [socket]);

  return { socket, on, off };
}
