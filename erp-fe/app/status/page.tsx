'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/language-switcher';
import { parseBuildInfo, type InfoResponse } from '@/lib/build-info';

interface HealthResponse {
  status?: string;
}

/** Public page: which build is running and whether the API is up. */
export default function StatusPage() {
  const { t } = useI18n();
  const info = useQuery({
    queryKey: ['build-info'],
    queryFn: () => apiFetch<InfoResponse>('/api/v1/actuator/info', { method: 'GET', showErrorToast: false }),
    retry: false,
  });
  const health = useQuery({
    queryKey: ['api-health'],
    queryFn: () => apiFetch<HealthResponse>('/api/v1/actuator/health', { method: 'GET', showErrorToast: false }),
    retry: false,
    refetchInterval: 30000,
  });
  const d = parseBuildInfo(info.data);
  const up = health.data?.status === 'UP';
  const rows: [string, string, React.ReactNode][] = [
    ['app', t('statusPage.app'), d.name],
    ['version', t('statusPage.version'), d.version ?? '—'],
    [
      'commit',
      'Commit',
      d.commit ? (
        <a
          className="font-mono underline"
          href={`https://github.com/hdung7903/erp-template/commit/${d.commit}`}
          target="_blank"
          rel="noreferrer"
        >
          {d.shortCommit}
        </a>
      ) : (
        '—'
      ),
    ],
    ['builtAt', t('statusPage.builtAt'), d.builtAt ?? '—'],
    ['api', 'API', health.isLoading ? t('statusPage.checking') : up ? t('statusPage.up') : t('statusPage.down')],
  ];
  return (
    <main className="mx-auto max-w-md p-8">
      <div className="mb-2 flex justify-end"><LanguageSwitcher /></div>
      <h1 className="mb-4 text-2xl font-semibold">{t('statusPage.title')}</h1>
      <dl className="divide-y rounded-md border">
        {rows.map(([id, k, v]) => (
          <div key={id} className="flex justify-between p-3 text-sm">
            <dt className="text-muted-foreground">{k}</dt>
            <dd data-testid={`status-${id}`}>{v}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
