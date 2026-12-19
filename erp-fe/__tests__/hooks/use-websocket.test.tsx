import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const lock = vi.hoisted(() => ({ locked: false }));
vi.mock('@/hooks/use-demo-lockdown', () => ({ useDemoLockdown: () => ({ locked: lock.locked, loading: false }) }));

import { useWebSocket } from '@/hooks/use-websocket';
import { REALTIME_EVENT } from '@/hooks/use-realtime-event';

class FakeWS {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
  static instances: FakeWS[] = [];
  readyState = 0;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  sent: string[] = [];
  constructor(public url: string) { FakeWS.instances.push(this); }
  send(m: string) { this.sent.push(m); }
  close() { this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.(); }
  msg(o: unknown) { this.onmessage?.({ data: typeof o === 'string' ? o : JSON.stringify(o) }); }
}

beforeEach(() => {
  vi.useFakeTimers();
  FakeWS.instances = [];
  lock.locked = false;
  localStorage.clear();
  vi.stubGlobal('WebSocket', FakeWS);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const flush = () => act(async () => { vi.advanceTimersByTime(1000); });

describe('useWebSocket', () => {
  it('does not connect without a token or when the demo is locked', () => {
    renderHook(() => useWebSocket());
    expect(FakeWS.instances).toHaveLength(0);
    localStorage.setItem('erp_auth_token', 'T');
    lock.locked = true;
    renderHook(() => useWebSocket());
    expect(FakeWS.instances).toHaveLength(0);
  });

  it('connects with the encoded token, reports connectivity, routes messages and sends', async () => {
    localStorage.setItem('erp_auth_token', 'a b');
    const onChannelMessage = vi.fn();
    const onDirectMessage = vi.fn();
    const onNotification = vi.fn();
    const events: unknown[] = [];
    const listener = (e: Event) => events.push((e as CustomEvent).detail);
    window.addEventListener(REALTIME_EVENT, listener);

    const { result, unmount } = renderHook(() => useWebSocket({ onChannelMessage, onDirectMessage, onNotification }));
    const ws = FakeWS.instances[0];
    expect(ws.url).toContain('/api/v1/ws/chat?token=a%20b');
    expect(result.current.isConnected).toBe(false);
    expect(result.current.send({ x: 1 })).toBe(false);
    act(() => ws.open());
    expect(result.current.isConnected).toBe(true);

    act(() => {
      ws.msg({ type: 'CHANNEL_MSG', id: 1 });
      ws.msg({ type: 'DM_MSG' });
      ws.msg({ type: 'NOTIFICATION' });
      ws.msg({ type: 'ISSUE_CHANGED' });
      ws.msg({ type: 'UNKNOWN' });
    });
    expect(onChannelMessage).toHaveBeenCalledTimes(1);
    expect(onDirectMessage).toHaveBeenCalledTimes(1);
    expect(onNotification).toHaveBeenCalledTimes(1);
    expect(events).toEqual([{ type: 'ISSUE_CHANGED' }]);

    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    act(() => ws.msg('not json'));
    expect(err).toHaveBeenCalled();
    err.mockRestore();

    expect(result.current.send({ hello: 'w' })).toBe(true);
    expect(ws.sent).toEqual([JSON.stringify({ hello: 'w' })]);

    unmount();
    await flush();
    expect(ws.readyState).toBe(3);
    window.removeEventListener(REALTIME_EVENT, listener);
  });

  it('reconnects with backoff after an abnormal close but not after a policy close', async () => {
    localStorage.setItem('erp_auth_token', 'T');
    const { unmount } = renderHook(() => useWebSocket());
    const ws = FakeWS.instances[0];
    act(() => ws.open());
    act(() => { ws.readyState = 3; ws.onclose?.({ code: 1006 }); });
    expect(FakeWS.instances).toHaveLength(1);
    await flush();
    expect(FakeWS.instances).toHaveLength(2);
    const ws2 = FakeWS.instances[1];
    act(() => { ws2.readyState = 3; ws2.onclose?.({ code: 1008 }); });
    await act(async () => { vi.advanceTimersByTime(60000); });
    expect(FakeWS.instances).toHaveLength(2);
    unmount();
    await flush();
  });
});
