'use client';

import type { WsChannelMessage, WsDirectMessage, WsNotification } from '@/types/realtime';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { REALTIME_EVENT } from '@/hooks/use-realtime-event';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws') + '/api/v1/ws/chat';

export interface UseWebSocketOptions {
  onChannelMessage?: (msg: WsChannelMessage) => void;
  onDirectMessage?: (msg: WsDirectMessage) => void;
  onNotification?: (notif: WsNotification) => void;
}

type OptionsRef = { current: UseWebSocketOptions };

/**
 * One shared socket per browser tab. Every `useWebSocket` caller (header, chat page, ...) registers
 * its handlers here instead of opening its own connection; the socket closes when the last caller
 * unmounts. Handlers are read through refs, so re-renders never reconnect.
 */
const subscribers = new Set<OptionsRef>();
const connectionListeners = new Set<() => void>();
let socket: WebSocket | null = null;
let refCount = 0;
let attempts = 0;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let closeTimer: ReturnType<typeof setTimeout> | null = null;

const notifyConnection = () => connectionListeners.forEach((l) => l());
const isOpen = () => typeof WebSocket !== 'undefined' && socket?.readyState === WebSocket.OPEN;
const subscribeConnection = (listener: () => void) => {
  connectionListeners.add(listener);
  return () => {
    connectionListeners.delete(listener);
  };
};

function dispatch(data: { type?: string }) {
  switch (data.type) {
    case 'CHANNEL_MSG':
      subscribers.forEach((s) => s.current.onChannelMessage?.(data as WsChannelMessage));
      break;
    case 'DM_MSG':
      subscribers.forEach((s) => s.current.onDirectMessage?.(data as WsDirectMessage));
      break;
    case 'NOTIFICATION':
      subscribers.forEach((s) => s.current.onNotification?.(data as WsNotification));
      break;
    case 'ISSUE_CHANGED':
    case 'SPRINT_CHANGED':
    case 'PRESENCE':
      window.dispatchEvent(new CustomEvent(REALTIME_EVENT, { detail: data }));
      break;
  }
}

function connect() {
  if (typeof window === 'undefined' || refCount === 0) return;
  const token = localStorage.getItem('erp_auth_token');
  if (!token) return;
  if (socket && (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN)) return;

  const ws = new WebSocket(`${WS_BASE_URL}?token=${encodeURIComponent(token)}`);
  socket = ws;

  ws.onopen = () => {
    attempts = 0;
    notifyConnection();
  };
  ws.onmessage = (event) => {
    try {
      dispatch(JSON.parse(event.data));
    } catch (err) {
      console.error('Failed to parse WebSocket message', err);
    }
  };
  ws.onclose = (event) => {
    if (socket === ws) socket = null;
    notifyConnection();
    // 1008/1003: the server refused us (bad token / bad payload); retrying would just loop
    if (refCount > 0 && event.code !== 1008 && event.code !== 1003) {
      const delay = Math.min(1000 * 2 ** attempts, 30000);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => {
        attempts += 1;
        connect();
      }, delay);
    }
  };
}

function acquire() {
  refCount += 1;
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  connect();
}

function release() {
  refCount -= 1;
  if (refCount > 0) return;
  // Deferred so a remount (React strict mode, route change) reuses the open socket
  closeTimer = setTimeout(() => {
    if (refCount > 0) return;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = null;
    socket?.close();
    socket = null;
  }, 300);
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const optionsRef = useRef<UseWebSocketOptions>(options);
  // Public demo: never open the socket (also while the lockdown flag is still loading)
  const { locked } = useDemoLockdown();
  const isConnected = useSyncExternalStore(subscribeConnection, isOpen, () => false);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    if (locked) return;
    subscribers.add(optionsRef);
    acquire();
    return () => {
      subscribers.delete(optionsRef);
      release();
    };
  }, [locked]);

  const send = useCallback((message: unknown) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
      return true;
    }
    console.warn('WebSocket: cannot send, socket is not connected.');
    return false;
  }, []);

  return { isConnected, send };
}
