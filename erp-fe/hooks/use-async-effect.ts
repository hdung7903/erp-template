'use client';

import { useEffect, type DependencyList } from 'react';

/**
 * Runs a data-synchronisation effect (fetch, then set state) one microtask later, so state is
 * never set synchronously inside the effect body, and ignores the work if the effect was
 * cleaned up first. Prefer `useQuery`/`useLoader` for plain loading; this is for pages whose
 * local state is also edited optimistically (board drag & drop, chat, forms).
 *
 * Add `useAsyncEffect` to `react-hooks/exhaustive-deps` `additionalHooks` (eslint.config.mjs).
 */
export function useAsyncEffect(effect: () => void | Promise<void>, deps: DependencyList) {
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void effect();
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps are supplied by the caller
  }, deps);
}
