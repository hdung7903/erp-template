'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { apiFetch } from '@/lib/api-client';
import type { InfoResponse } from '@/lib/build-info';
import { useI18n } from '@/lib/i18n';


/** Shows which commit is running, so a reviewer can match the live demo to the repo. */
export function BuildInfo() {
  const { t } = useI18n();
  const { data } = useQuery({
    queryKey: ['build-info'],
    queryFn: () => apiFetch<InfoResponse>('/api/v1/actuator/info', { method: 'GET', showErrorToast: false }),
    staleTime: Infinity,
    retry: false,
  });
  const commit = data?.app?.commit;
  if (!commit || commit === 'unknown') return null;
  const short = commit.slice(0, 7);
  const version = data?.build?.version;
  return (
    <div className="flex items-center justify-center gap-2 px-2 pb-1 group-data-[collapsible=icon]:hidden">
    <a
      href={`https://github.com/hdung7903/erp-template/commit/${commit}`}
      target="_blank"
      rel="noreferrer"
      className="text-center font-mono text-[10px] text-zinc-500 hover:text-zinc-300"
      title={t('common.runningVersion')}
    >
      {version ? `v${version} · ` : ''}{t('common.build', { short })}
    </a>
    <Link href="/status" className="font-mono text-[10px] text-zinc-500 hover:text-zinc-300">
      {t('common.status2')}
    </Link>
    </div>
  );
}
