/**
 * Socket.IO Hook
 * Manages WebSocket connection and real-time event handling.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:3001';

export function useSocket() {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    // Create socket connection
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket.IO] Connected:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[Socket.IO] Disconnected');
      setIsConnected(false);
    });

    // Listen for real-time attack alerts
    socket.on('attack-alert', (alert) => {
      console.log('[Socket.IO] Attack alert received:', alert);
      setAlerts(prev => [alert, ...prev].slice(0, 50)); // Keep last 50
    });

    // Listen for new log entries
    socket.on('new-log', (log) => {
      setLogs(prev => [log, ...prev].slice(0, 100)); // Keep last 100
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const clearAlerts = useCallback(() => setAlerts([]), []);
  const clearLogs = useCallback(() => setLogs([]), []);

  return {
    socket: socketRef.current,
    isConnected,
    alerts,
    logs,
    clearAlerts,
    clearLogs
  };
}
