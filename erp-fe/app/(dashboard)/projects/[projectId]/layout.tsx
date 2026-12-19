'use client';

import { use, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AccessDenied } from '@/components/shared/access-denied';
import { ApiError, apiFetch } from '@/lib/api-client';

/**
 * Checks project access once for every sub-page (board, backlog, members, ...), so a user who is
 * not a project member sees a clear "no access" page instead of a failed load and an error toast.
 */
export default function ProjectLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);
  const { isPending, error } = useQuery({
    queryKey: ['project-access', projectId],
    queryFn: () =>
      apiFetch(`/api/v1/projects/key/${encodeURIComponent(projectId)}`, {
        method: 'GET',
        showErrorToast: false,
      }),
    retry: false,
  });

  if (isPending) return <div className="p-8 text-sm text-zinc-500">Đang kiểm tra quyền truy cập…</div>;
  if (error instanceof ApiError && error.status === 403) return <AccessDenied what="dự án này" />;
  return <>{children}</>;
}
