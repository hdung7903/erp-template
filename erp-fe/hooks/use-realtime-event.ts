'use client';

import { useEffect, useRef } from 'react';

export const REALTIME_EVENT = 'erp:realtime';

export interface RealtimeEvent {
  type: 'ISSUE_CHANGED' | 'SPRINT_CHANGED' | 'PRESENCE' | string;
  [key: string]: unknown;
}

/** Subscribes to server-pushed events re-dispatched by `useWebSocket` on `window`. */
export function useRealtimeEvent(types: string[], handler: (event: RealtimeEvent) => void) {
  const handlerRef = useRef(handler);
  const typesKey = types.join('|');

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const wanted = new Set(typesKey.split('|'));
    const listener = (e: Event) => {
      const data = (e as CustomEvent<RealtimeEvent>).detail;
      if (data && wanted.has(data.type)) handlerRef.current(data);
    };
    window.addEventListener(REALTIME_EVENT, listener);
    return () => window.removeEventListener(REALTIME_EVENT, listener);
  }, [typesKey]);
}
