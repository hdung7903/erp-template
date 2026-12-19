'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';

interface InfoResponse {
  app?: { name?: string; commit?: string };
}

/** Shows which commit is running, so a reviewer can match the live demo to the repo. */
export function BuildInfo() {
  const { data } = useQuery({
    queryKey: ['build-info'],
    queryFn: () => apiFetch<InfoResponse>('/api/v1/actuator/info', { method: 'GET', showErrorToast: false }),
    staleTime: Infinity,
    retry: false,
  });
  const commit = data?.app?.commit;
  if (!commit || commit === 'unknown') return null;
  const short = commit.slice(0, 7);
  return (
    <a
      href={`https://github.com/hdung7903/erp-template/commit/${commit}`}
      target="_blank"
      rel="noreferrer"
      className="px-2 pb-1 text-center font-mono text-[10px] text-zinc-500 hover:text-zinc-300 group-data-[collapsible=icon]:hidden"
      title="Phiên bản đang chạy"
    >
      bản dựng {short}
    </a>
  );
}
