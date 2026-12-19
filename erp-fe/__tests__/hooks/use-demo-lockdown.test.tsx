import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// A plain forwarding function (not vi.fn) so a rejected promise is not tracked as unhandled by vitest
const impl = vi.hoisted(() => ({ current: (() => Promise.resolve({})) as () => Promise<unknown> }));
const calls = vi.hoisted(() => ({ n: 0 }));
vi.mock('@/lib/api-client', () => ({
  apiFetch: () => {
    calls.n += 1;
    return impl.current();
  },
}));

import { resolveDemoLockdown, useDemoLockdown } from '@/hooks/use-demo-lockdown';


function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return Wrapper;
}

describe('resolveDemoLockdown', () => {
  it('defaults to locked while loading', () => {
    expect(resolveDemoLockdown(undefined, true, false)).toEqual({ locked: true, loading: true });
  });
  it('uses the backend flag when present, ignoring env', () => {
    expect(resolveDemoLockdown({ app: { demoLockdown: false } }, false, true).locked).toBe(false);
    expect(resolveDemoLockdown({ app: { demoLockdown: true } }, false, false).locked).toBe(true);
  });
  it('falls back to env when the flag is missing or the request failed', () => {
    expect(resolveDemoLockdown({ app: {} }, false, true).locked).toBe(true);
    expect(resolveDemoLockdown(undefined, false, false)).toEqual({ locked: false, loading: false });
  });
});

describe('useDemoLockdown', () => {
  beforeEach(() => {
    calls.n = 0;
  });

  it('is locked while loading, then unlocked when backend says false', async () => {
    impl.current = () => Promise.resolve({ app: { demoLockdown: false } });
    const { result } = renderHook(() => useDemoLockdown(), { wrapper: wrapper() });
    expect(result.current).toEqual({ locked: true, loading: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.locked).toBe(false);
  });

  it('stays locked when backend says true', async () => {
    impl.current = () => Promise.resolve({ app: { demoLockdown: true } });
    const { result } = renderHook(() => useDemoLockdown(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.locked).toBe(true);
  });

  it('falls back to the env default (unlocked) when the request fails', async () => {
    impl.current = () => new Promise((_, reject) => setTimeout(() => reject(new Error('down')), 0));
    const { result } = renderHook(() => useDemoLockdown(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.locked).toBe(false);
  });

  it('fetches /actuator/info only once across hook instances', async () => {
    impl.current = () => Promise.resolve({ app: { demoLockdown: true } });
    const w = wrapper();
    const a = renderHook(() => useDemoLockdown(), { wrapper: w });
    renderHook(() => useDemoLockdown(), { wrapper: w });
    await waitFor(() => expect(a.result.current.loading).toBe(false));
    expect(calls.n).toBe(1);
  });
});
