'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { parseBuildInfo, type InfoResponse } from '@/lib/build-info';

interface HealthResponse {
  status?: string;
}

/** Public page: which build is running and whether the API is up. */
export default function StatusPage() {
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
  const rows: [string, React.ReactNode][] = [
    ['Ứng dụng', d.name],
    ['Phiên bản', d.version ?? '—'],
    [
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
    ['Thời điểm build', d.builtAt ?? '—'],
    ['API', health.isLoading ? 'Đang kiểm tra…' : up ? 'Hoạt động (UP)' : 'Không phản hồi'],
  ];
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="mb-4 text-2xl font-semibold">Trạng thái hệ thống</h1>
      <dl className="divide-y rounded-md border">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between p-3 text-sm">
            <dt className="text-muted-foreground">{k}</dt>
            <dd data-testid={`status-${k}`}>{v}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
