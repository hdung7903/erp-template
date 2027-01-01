'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { issueService } from '@/services/issue';
import { projectService } from '@/services/project';
import { splitMentions, type MentionCandidate } from '@/lib/mentions';
import { MentionInput } from './mention-input';
import { IssueAttachmentsPanel } from './issue-attachments-panel';
import { EpicChip } from '@/features/epics/epic-chip';
import { EpicSelect } from '@/features/epics/epic-select';
import { IssueWorklogPanel } from '@/features/worklog/issue-worklog-panel';
import { IssueLinksPanel } from '@/features/projects/issue-links-panel';
import { IssueRelationsPanel } from '@/features/projects/issue-relations-panel';
import type { KanbanIssue } from './types';
import { issueTypeBadge, priorityBadge } from './issue-badges';
import { useI18n } from '@/lib/i18n';

interface IssueDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Issue to show; its detail (with comments) is fetched and cached by the dialog. */
  issueId: string | null;
  /** All issues of the board, offered as link candidates. */
  issues: KanbanIssue[];
  onMove: (id: string, next: KanbanIssue['status']) => void | Promise<void>;
}

export function IssueDetailDialog({ open, onOpenChange, issueId, issues, onMove }: IssueDetailDialogProps) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState('');

  const { data: selectedIssue = null } = useQuery({
    queryKey: queryKeys.issues.detail(issueId ?? ''),
    queryFn: () => issueService.getIssueDetail(issueId!),
    enabled: open && !!issueId,
    staleTime: 0,
  });
  const projectId = selectedIssue?.projectId;

  const { data: members } = useQuery({
    queryKey: queryKeys.projects.members(projectId ?? ''),
    queryFn: () => projectService.getProjectDetail(projectId!),
    enabled: !!projectId,
    select: (p) => p.members ?? [],
  });
  const candidates: MentionCandidate[] = useMemo(
    () => (members ?? []).map((m) => ({ userId: m.userId, fullName: m.fullName, email: m.email })),
    [members],
  );

  const addComment = useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) => issueService.addComment(id, content),
    // Reload issue detail to fetch the new comments list
    onSuccess: (_d, { id }) => queryClient.invalidateQueries({ queryKey: queryKeys.issues.detail(id) }),
  });
  const isSubmittingComment = addComment.isPending;

  const changeEpic = useMutation({
    mutationFn: ({ id, epicId }: { id: string; epicId: string }) =>
      issueService.updateIssue(id, epicId ? { epicId } : { clearEpic: true }),
    onSuccess: (_d, { id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.issues.detail(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
    },
  });

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedIssue) return;

    try {
      await addComment.mutateAsync({ id: selectedIssue.id, content: newComment.trim() });
      toast.success(t('projects.commentPostedSuccessfully'));
      setNewComment('');
    } catch (err) {
      console.error('Không thể thêm bình luận', err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 p-0 gap-0 overflow-hidden">
        {selectedIssue && (
          <div className="flex flex-col md:flex-row h-[600px]">
            {/* Left Side: Detail & Discussion */}
            <div className="flex-1 p-6 overflow-y-auto border-r border-zinc-100 dark:border-zinc-900/60 space-y-5">
              <div className="flex items-center gap-2">
                {issueTypeBadge(selectedIssue.issueType)}
                <span className="font-mono text-xs font-bold text-zinc-400 dark:text-zinc-500">
                  {selectedIssue.issueKey}
                </span>
                <EpicChip epicKey={selectedIssue.epicKey} epicName={selectedIssue.epicName} epicColour={selectedIssue.epicColour} />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
                  {selectedIssue.title}
                </h3>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {t('projects.taskDescription')}
                </h4>
                <div className="text-xs text-zinc-600 dark:text-zinc-400 bg-zinc-50/80 dark:bg-zinc-900/40 p-4 rounded-xl border border-zinc-100 dark:border-zinc-900/60 leading-relaxed whitespace-pre-wrap">
                  {selectedIssue.description || t('common.noDetailedDescription')}
                </div>
              </div>

              <IssueAttachmentsPanel issueId={selectedIssue.id} />

              {/* Comments Section */}
              <div className="space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-900/60">
                <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {t('projects.discussionCount', { n: selectedIssue.comments?.length || 0 })}
                </h4>

                <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
                  {selectedIssue.comments && selectedIssue.comments.length > 0 ? (
                    selectedIssue.comments.map((comment) => (
                      <div key={comment.id} className="flex gap-2.5 items-start text-xs">
                        <Avatar className="h-6 w-6 shrink-0 border border-zinc-100 dark:border-zinc-800">
                          <AvatarImage src={comment.senderAvatar || undefined} />
                          <AvatarFallback className="text-[10px] bg-zinc-100 font-bold dark:bg-zinc-900">
                            {comment.senderName.split(' ').pop()?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 bg-zinc-50 dark:bg-zinc-900/60 p-3 rounded-xl border border-zinc-100 dark:border-zinc-900/60">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-semibold text-zinc-800 dark:text-zinc-200 text-xxs">
                              {comment.senderName}
                            </span>
                            <span className="text-[10px] text-zinc-400 font-normal">
                              {new Date(comment.createdAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-zinc-600 dark:text-zinc-400 text-xxs leading-relaxed whitespace-pre-wrap">
                            {splitMentions(comment.content, comment.mentions).map((seg, i) =>
                              seg.mention ? (
                                <span key={i} className="rounded bg-indigo-50 px-0.5 font-semibold text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                                  {seg.text}
                                </span>
                              ) : (
                                <React.Fragment key={i}>{seg.text}</React.Fragment>
                              )
                            )}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xxs text-zinc-400 dark:text-zinc-500 italic">{t('projects.noCommentsYet')}</p>
                  )}
                </div>

                {/* Add comment Form */}
                <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-2">
                  <MentionInput
                    placeholder={t('projects.writeACommentType')}
                    value={newComment}
                    onChange={setNewComment}
                    candidates={candidates}
                    disabled={isSubmittingComment}
                    className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs flex-1"
                  />
                  <Button
                    type="submit"
                    disabled={isSubmittingComment || !newComment.trim()}
                    className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs px-4 font-semibold"
                  >
                    {isSubmittingComment ? t('projects.sending') : t('projects.send')}
                  </Button>
                </form>
              </div>
            </div>

            {/* Right Side: Attributes */}
            <div className="w-full md:w-[280px] bg-zinc-50/50 dark:bg-zinc-950/20 p-6 overflow-y-auto space-y-5 text-xs">
              <div className="space-y-4">
                {/* Status */}
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{t('common.status')}</Label>
                  <Select
                    value={selectedIssue.status}
                    onValueChange={(val) => onMove(selectedIssue.id, val as KanbanIssue['status'])}
                  >
                    <SelectTrigger className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="TODO">{t('projects.toDo')}</SelectItem>
                      <SelectItem value="IN_PROGRESS">{t('projects.inProgress')}</SelectItem>
                      <SelectItem value="IN_REVIEW">{t('projects.inTesting')}</SelectItem>
                      <SelectItem value="DONE">{t('projects.done')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Epic */}
                <div className="space-y-1.5">
                  <Label htmlFor="detail-epic" className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{t('epics.field')}</Label>
                  <EpicSelect
                    id="detail-epic"
                    projectId={selectedIssue.projectId}
                    value={selectedIssue.epicId ?? ''}
                    disabled={changeEpic.isPending}
                    onChange={(epicId) => changeEpic.mutate({ id: selectedIssue.id, epicId })}
                    className="w-full h-9 rounded-xl border border-input bg-transparent px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                  />
                </div>

                {/* Priority */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">{t('common.priority')}</span>
                  <div className="flex items-center gap-1.5 py-1">
                    {priorityBadge(selectedIssue.priority)}
                  </div>
                </div>

                {/* Story Points */}
                {selectedIssue.storyPoints !== undefined && selectedIssue.storyPoints !== null && (
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Story Points</span>
                    <span className="inline-flex h-6 px-2.5 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900 font-mono text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      {selectedIssue.storyPoints} Points
                    </span>
                  </div>
                )}

                {/* Assignee */}
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{t('common.actor')}</Label>
                  <div className="flex items-center gap-2 bg-white dark:bg-zinc-950 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-900/60">
                    <Avatar className="h-6.5 w-6.5 border border-zinc-100 dark:border-zinc-800">
                      <AvatarImage src={selectedIssue.assigneeAvatar || undefined} />
                      <AvatarFallback className="text-xxxxs font-bold">
                        {selectedIssue.assigneeName ? selectedIssue.assigneeName.split(' ').pop()?.charAt(0) : '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="truncate">
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200 text-xxs truncate">
                        {selectedIssue.assigneeName || t('common.unassigned')}
                      </p>
                      <p className="text-[9px] text-zinc-400 truncate">
                        {selectedIssue.assigneeEmail || '-'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Reporter */}
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{t('projects.reporter')}</Label>
                  <div className="flex items-center gap-2 bg-white dark:bg-zinc-950 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-900/60">
                    <Avatar className="h-6.5 w-6.5 border border-zinc-100 dark:border-zinc-800">
                      <AvatarFallback className="text-xxxxs font-bold">
                        {selectedIssue.reporterName ? selectedIssue.reporterName.split(' ').pop()?.charAt(0) : '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="truncate">
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200 text-xxs truncate">
                        {selectedIssue.reporterName || t('common.system')}
                      </p>
                      <p className="text-[9px] text-zinc-400 truncate">
                        {selectedIssue.reporterEmail || '-'}
                      </p>
                    </div>
                  </div>
                </div>

                <IssueRelationsPanel key={`rel-${selectedIssue.id}`} issue={selectedIssue} candidates={issues} />

                <IssueLinksPanel key={`links-${selectedIssue.id}`} issueId={selectedIssue.id} />

                {/* Time tracking */}
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                  <IssueWorklogPanel
                    key={selectedIssue.id}
                    issueId={selectedIssue.id}
                    estimatedHours={selectedIssue.estimatedHours}
                  />
                </div>

                {/* Dates */}
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-900/60 space-y-2 text-[10px] text-zinc-400 font-semibold">
                  <div className="flex justify-between">
                    <span>{t('projects.created')}</span>
                    <span className="text-zinc-600 dark:text-zinc-300">
                      {new Date(selectedIssue.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('projects.updated')}</span>
                    <span className="text-zinc-600 dark:text-zinc-300">
                      {new Date(selectedIssue.updatedAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Button
                  onClick={() => onOpenChange(false)}
                  variant="outline"
                  className="w-full rounded-xl text-xs font-semibold"
                >
                  {t('projects.closeDetails')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
