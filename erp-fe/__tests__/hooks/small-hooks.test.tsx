import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDebounced } from '@/hooks/use-debounced';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import { useLoader } from '@/hooks/use-loader';
import { useRealtimeEvent, REALTIME_EVENT } from '@/hooks/use-realtime-event';
import { useIsMobile } from '@/hooks/use-mobile';

afterEach(() => vi.useRealTimers());

describe('useDebounced', () => {
  it('only publishes the last value after the delay', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useDebounced(v, 200), { initialProps: { v: 'a' } });
    rerender({ v: 'b' });
    rerender({ v: 'c' });
    expect(result.current).toBe('a');
    act(() => { vi.advanceTimersByTime(199); });
    expect(result.current).toBe('a');
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current).toBe('c');
  });
});

describe('useAsyncEffect', () => {
  it('runs the effect in a microtask and skips it after cleanup', async () => {
    const fn = vi.fn();
    const { unmount } = renderHook(() => useAsyncEffect(fn, []));
    expect(fn).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
    const fn2 = vi.fn();
    const h = renderHook(() => useAsyncEffect(fn2, []));
    h.unmount();
    await Promise.resolve();
    expect(fn2).not.toHaveBeenCalled();
    unmount();
  });
});

describe('useLoader', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
  );

  it('loads, then reloads on demand', async () => {
    const fn = vi.fn().mockResolvedValueOnce('one').mockResolvedValueOnce('two');
    const key = ['k'];
    const { result } = renderHook(() => useLoader(key, fn), { wrapper });
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toBe('one'));
    expect(result.current.loading).toBe(false);
    await act(async () => { await result.current.reload(); });
    await waitFor(() => expect(result.current.data).toBe('two'));
  });

  it('does not fetch or report loading when disabled', () => {
    const fn = vi.fn();
    const { result } = renderHook(() => useLoader(['d'], fn, false), { wrapper });
    expect(fn).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });
});

describe('useRealtimeEvent', () => {
  const fire = (detail: unknown) => window.dispatchEvent(new CustomEvent(REALTIME_EVENT, { detail }));

  it('delivers only subscribed event types and unsubscribes on unmount', () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() => useRealtimeEvent(['ISSUE_CHANGED'], handler));
    fire({ type: 'ISSUE_CHANGED', id: 1 });
    fire({ type: 'SPRINT_CHANGED' });
    fire(null);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ type: 'ISSUE_CHANGED', id: 1 });
    unmount();
    fire({ type: 'ISSUE_CHANGED' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('always calls the latest handler', () => {
    const a = vi.fn();
    const b = vi.fn();
    const { rerender } = renderHook(({ h }) => useRealtimeEvent(['PRESENCE'], h), { initialProps: { h: a } });
    rerender({ h: b });
    fire({ type: 'PRESENCE' });
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalled();
  });
});

describe('useIsMobile', () => {
  it('reflects the viewport width', () => {
    window.matchMedia = vi.fn().mockReturnValue({ addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never;
    window.innerWidth = 500;
    expect(renderHook(() => useIsMobile()).result.current).toBe(true);
    window.innerWidth = 1200;
    expect(renderHook(() => useIsMobile()).result.current).toBe(false);
  });
});
