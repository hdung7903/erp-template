'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { InfoResponse } from '@/lib/build-info';

/** Build-time fallback used when the backend flag is unavailable (e.g. /actuator/info unreachable). */
const ENV_LOCKDOWN = process.env.NEXT_PUBLIC_DEMO_LOCKDOWN === 'true';

export interface DemoLockdownState {
  /** True when account creation, passwords, e-mail and realtime features are disabled. */
  locked: boolean;
  /** True until /actuator/info has answered (locked is true meanwhile, to avoid flashing the real UI). */
  loading: boolean;
}

/**
 * Pure resolution rule: loading -> locked (safe default); backend flag wins when present;
 * otherwise (error or flag missing) fall back to NEXT_PUBLIC_DEMO_LOCKDOWN.
 */
export function resolveDemoLockdown(
  info: InfoResponse | undefined | null,
  isPending: boolean,
  envFlag: boolean = ENV_LOCKDOWN,
): DemoLockdownState {
  if (isPending) return { locked: true, loading: true };
  const flag = info?.app?.demoLockdown;
  return { locked: typeof flag === 'boolean' ? flag : envFlag, loading: false };
}

/** Reads app.demoLockdown from the public actuator info endpoint once (cached, shared with BuildInfo). */
export function useDemoLockdown(): DemoLockdownState {
  const { data, isPending } = useQuery({
    queryKey: ['build-info'],
    queryFn: () => apiFetch<InfoResponse>('/api/v1/actuator/info', { method: 'GET', showErrorToast: false }),
    staleTime: Infinity,
    retry: false,
  });
  return resolveDemoLockdown(data, isPending);
}
