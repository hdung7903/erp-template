'use client';

import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Thin wrapper over TanStack Query for "load a bundle, show a spinner, reload after mutations"
 * pages. Errors are already toasted by apiFetch, so a failed load simply yields `data: undefined`.
 */
export function useLoader<T>(key: readonly unknown[], fn: () => Promise<T>, enabled = true) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: key, queryFn: fn, enabled });
  const reload = useCallback(
    () => queryClient.invalidateQueries({ queryKey: key as unknown[] }),
    [queryClient, key],
  );
  return { data: query.data, loading: query.isPending && enabled, reload };
}
