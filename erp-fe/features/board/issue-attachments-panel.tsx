'use client';

import React, { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { Paperclip, Trash2, Download } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { apiDownload } from '@/lib/api-client';
import { issueAttachmentService, type IssueAttachmentDto } from '@/services/issue';
import { useI18n } from '@/lib/i18n';
import { tr } from '@/lib/i18n/runtime';

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.zip', '.rar', '.7z', '.txt',
];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Returns an error message when the file may not be uploaded, otherwise null. */
export function validateAttachment(file: { name: string; size: number }): string | null {
  const dot = file.name.lastIndexOf('.');
  const ext = dot < 0 ? '' : file.name.slice(dot).toLowerCase();
  if (!ALLOWED_ATTACHMENT_EXTENSIONS.includes(ext)) {
    return tr('projects.unsupportedFileFormatAllowed', { n1: ALLOWED_ATTACHMENT_EXTENSIONS.join(', ') });
  }
  if (file.size > MAX_ATTACHMENT_BYTES) return tr('projects.theFileSizeExceeds');
  if (file.size === 0) return tr('projects.theFileMustNot');
  return null;
}

export function IssueAttachmentsPanel({ issueId }: { issueId: string }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const key = queryKeys.issues.attachments(issueId);

  const { data } = useQuery({
    queryKey: key,
    queryFn: () => issueAttachmentService.list(issueId).catch(() => [] as IssueAttachmentDto[]),
  });
  const items = data ?? [];

  const upload = useMutation({
    mutationFn: (file: File) => issueAttachmentService.upload(issueId, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });
  const remove = useMutation({
    mutationFn: (a: IssueAttachmentDto) => issueAttachmentService.remove(a.id),
    onSuccess: (_d, a) =>
      queryClient.setQueryData<IssueAttachmentDto[]>(key, (prev) => (prev ?? []).filter((x) => x.id !== a.id)),
  });
  const uploading = upload.isPending;

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const error = validateAttachment(file);
    if (error) {
      toast.error(error);
      return;
    }
    try {
      await upload.mutateAsync(file);
      toast.success(t('projects.attachmentUploaded'));
    } catch (err) {
      console.error('Không thể tải tệp lên', err);
    }
  };

  const onDelete = async (a: IssueAttachmentDto) => {
    try {
      await remove.mutateAsync(a);
    } catch (err) {
      console.error('Không thể xóa tệp', err);
    }
  };

  return (
    <div className="space-y-2 pt-4 border-t border-zinc-100 dark:border-zinc-900/60">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300">{t('projects.attachmentsCount', { n: items.length })}</h4>
        <input ref={fileRef} type="file" className="hidden" data-testid="attachment-input" onChange={onPick} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="h-7 rounded-lg text-xs"
        >
          <Paperclip className="mr-1 h-3 w-3" />
          {uploading ? t('common.loading2') : t('projects.attachments')}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-xxs text-zinc-400 italic">{t('projects.noAttachmentsYet')}</p>
      ) : (
        <ul className="space-y-1">
          {items.map((a) => (
            <li key={a.id} className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => apiDownload(`/api/v1/issues/attachments/${a.id}`, a.fileName).catch(() => {})}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-indigo-600 hover:underline"
                title={`${a.fileName} - ${a.uploaderName}`}
              >
                <Download className="h-3 w-3 shrink-0" />
                <span className="truncate">{a.fileName}</span>
              </button>
              <span className="shrink-0 text-[10px] text-zinc-400">{formatFileSize(a.sizeBytes)}</span>
              <button
                type="button"
                aria-label={t('projects.delete3', { fileName: a.fileName })}
                onClick={() => onDelete(a)}
                className="shrink-0 text-zinc-400 hover:text-red-500"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
