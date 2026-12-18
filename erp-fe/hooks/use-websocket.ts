'use client';

import type { WsChannelMessage, WsDirectMessage, WsNotification } from '@/types/realtime';
import { useEffect, useRef, useState, useCallback } from 'react';
import { REALTIME_EVENT } from '@/hooks/use-realtime-event';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws') + '/api/v1/ws/chat';

export interface UseWebSocketOptions {
  onChannelMessage?: (msg: WsChannelMessage) => void;
  onDirectMessage?: (msg: WsDirectMessage) => void;
  onNotification?: (notif: WsNotification) => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  // Indirection so the reconnect timer can call the latest `connect` without self-reference
  const connectRef = useRef<() => void>(() => {});

  const { onChannelMessage, onDirectMessage, onNotification } = options;

  const connect = useCallback(() => {
    if (typeof window === 'undefined') return;

    const token = localStorage.getItem('erp_auth_token');
    if (!token) {
      console.warn('WebSocket: No auth token found, postponing connection.');
      return;
    }

    if (socketRef.current && (socketRef.current.readyState === WebSocket.CONNECTING || socketRef.current.readyState === WebSocket.OPEN)) {
      return;
    }

    const url = `${WS_BASE_URL}?token=${token}`;
    console.log('Connecting to WebSocket:', WS_BASE_URL);

    const ws = new WebSocket(url);
    socketRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket connection established.');
      setIsConnected(true);
      reconnectAttemptsRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket received:', data);

        if (data.type === 'CHANNEL_MSG' && onChannelMessage) {
          onChannelMessage(data);
        } else if (data.type === 'DM_MSG' && onDirectMessage) {
          onDirectMessage(data);
        } else if (data.type === 'ISSUE_CHANGED' || data.type === 'SPRINT_CHANGED' || data.type === 'PRESENCE') {
          window.dispatchEvent(new CustomEvent(REALTIME_EVENT, { detail: data }));
        } else if (data.type === 'NOTIFICATION' && onNotification) {
          onNotification(data);
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message', err);
      }
    };

    ws.onclose = (event) => {
      console.log('WebSocket connection closed:', event.reason);
      setIsConnected(false);
      socketRef.current = null;

      if (event.code !== 1008 && event.code !== 1003) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        console.log(`WebSocket: Scheduling reconnect in ${delay}ms`);
        
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }

        reconnectTimeoutRef.current = setTimeout(() => {
          reconnectAttemptsRef.current += 1;
          connectRef.current();
        }, delay);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket encountered error:', error);
    };
  }, [onChannelMessage, onDirectMessage, onNotification]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setIsConnected(false);
  }, []);

  const send = useCallback((message: unknown) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(message));
      return true;
    }
    console.warn('WebSocket: Cannot send message, socket is not connected.');
    return false;
  }, []);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    send,
    reconnect: connect,
  };
}
